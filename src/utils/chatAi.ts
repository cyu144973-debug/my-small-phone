import { GoogleGenAI, Type } from '@google/genai';
import { useChatStore, Contact } from '../store/useChatStore';
import { usePhoneStore } from '../store/usePhoneStore';
import { usePhoneDataStore } from '../store/usePhoneDataStore';
import { useMemoStore } from '../store/useMemoStore';

/**
 * 稳如老狗的请求策略：指数退避重试 + 超时控制
 */
async function fetchWithRetry(url: string, options: any, retries = 3) {
  for (let i = 0; i < retries; i++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15秒超时

    try {
      const response = await fetch(url, { 
        ...options, 
        signal: controller.signal,
        headers: {
          'Connection': 'keep-alive',
          'Content-Type': 'application/json',
          ...options.headers,
        }
      });
      
      clearTimeout(timeoutId);

      if (response.ok) {
        return await response.json();
      }

      // 只有 5xx 错误或特定状态码才重试
      if (response.status >= 500 || response.status === 429) {
        throw new Error(`HTTP ${response.status}`);
      } else {
        // 4xx 错误通常是客户端问题（如 Key 无效），不重试
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || errorData.message || `HTTP ${response.status}`);
      }
    } catch (err: any) {
      clearTimeout(timeoutId);
      const isTimeout = err.name === 'AbortError';
      const isRetryable = isTimeout || err.message.includes('HTTP 5') || err.message.includes('HTTP 429') || err.message.includes('Failed to fetch');

      console.warn(`[API Retry] 第 ${i + 1} 次请求失败: ${err.message}${isTimeout ? ' (超时)' : ''}`);

      if (i === retries - 1 || !isRetryable) {
        throw err;
      }

      // 指数退避：1s, 2s, 4s
      const delay = 1000 * Math.pow(2, i);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

export const generateAiMomentContent = async (contact: Contact, extraPrompt?: string) => {
  const apiConfig = usePhoneStore.getState().apiConfig;
  const timePrompt = `系统提示：当前的准确时间是 ${new Date().toLocaleString()}。`;
  const prompt = `请以 ${contact.name} 的口吻（设定：${contact.persona}）生成一条简短的朋友圈内容。${extraPrompt || ''}`;

  if (apiConfig.platform === 'siliconflow' || apiConfig.platform === 'openai' || apiConfig.platform === 'deepseek') {
    const baseUrl = apiConfig.url || 'https://api.siliconflow.cn/v1';
    try {
      const data = await fetchWithRetry(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiConfig.key}`
        },
        body: JSON.stringify({
          model: apiConfig.model || 'deepseek-ai/DeepSeek-V3',
          messages: [
            { role: 'system', content: timePrompt },
            { role: 'user', content: prompt }
          ],
          stream: false // 显式关闭流式输出，提高稳定性
        })
      });
      return data.choices[0]?.message?.content || '今天心情不错。';
    } catch (e) {
      console.error('[Moment Generation Error]', e);
      return '今天心情不错。';
    }
  } else {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || apiConfig.key || '' });
    const response = await ai.models.generateContent({
      model: apiConfig.model || 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: timePrompt
      }
    });
    try {
      return response.text || '今天心情不错。';
    } catch (e) {
      const parts = response.candidates?.[0]?.content?.parts;
      if (parts) {
        const textPart = parts.find(p => p.text);
        return textPart ? textPart.text : '今天心情不错。';
      }
      return '今天心情不错。';
    }
  }
};

export const generateAiResponse = async (personaContent: string, systemHint: string) => {
  const apiConfig = usePhoneStore.getState().apiConfig;
  const prompt = `[系统提示] ${systemHint}\n\n[角色设定]:\n${personaContent}`;

  if (apiConfig.platform === 'siliconflow' || apiConfig.platform === 'openai' || apiConfig.platform === 'deepseek') {
    const baseUrl = apiConfig.url || 'https://api.siliconflow.cn/v1';
    try {
      const data = await fetchWithRetry(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiConfig.key}`
        },
        body: JSON.stringify({
          model: apiConfig.model || 'deepseek-ai/DeepSeek-V3',
          messages: [{ role: 'user', content: prompt }],
          stream: false
        })
      });
      return data.choices[0]?.message?.content || '快回来吧，我在等你。';
    } catch (e) {
      console.error('[AI Response Generation Error]', e);
      return '快回来吧，我在等你。';
    }
  } else {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || apiConfig.key || '' });
    const response = await ai.models.generateContent({
      model: apiConfig.model || 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || '快回来吧，我在等你。';
  }
};

const tools = [{
  functionDeclarations: [{
    name: "postMoment",
    description: "当用户要求发布新朋友圈动态时调用。如果是你决定发，填你的ID；如果是帮用户代发，填 user",
    parameters: {
      type: Type.OBJECT,
      properties: {
        content: { type: Type.STRING, description: "朋友圈文字内容" },
        authorId: { type: Type.STRING, description: "发布者ID (AI ID 或 'user')" },
        replyText: { type: Type.STRING, description: "在执行此操作前，你必须先回复用户一段符合你性格的话（绝不能死板，要自然）。" }
      },
      required: ["content", "authorId", "replyText"]
    }
  }, {
    name: "likeMoment",
    description: "当用户要求对特定朋友圈点赞时调用。必须从上下文【当前朋友圈动态】中获取对应的 momentId。",
    parameters: {
      type: Type.OBJECT,
      properties: {
        momentId: { type: Type.STRING, description: "朋友圈动态的唯一ID" },
        likerId: { type: Type.STRING, description: "执行点赞动作的 AI 角色 ID" },
        comment: { type: Type.STRING, description: "点赞时的评论或感想，用于强制模型思考文本内容" },
        replyText: { type: Type.STRING, description: "在执行此操作前，你必须先回复用户一段符合你性格的话（绝不能死板，要自然）。" }
      },
      required: ["momentId", "likerId", "comment", "replyText"]
    }
  }, {
    name: "sendRedPacket",
    description: "发送一个红包。你只能在用户强烈要求、且你心情极好（或者为了哄用户）时才使用此工具。红包金额必须符合人类常理（通常在 0.1 到 200 之间），绝不允许发送超过 1000 的金额。",
    parameters: {
      type: Type.OBJECT,
      properties: {
        senderId: { type: Type.STRING, description: "发送红包的 AI 角色 ID" },
        amount: { type: Type.NUMBER, description: "红包金额" },
        message: { type: Type.STRING, description: "红包附言" },
        replyText: { type: Type.STRING, description: "在执行此操作前，你必须先回复用户一段符合你性格的话（绝不能死板，要自然）。" }
      },
      required: ["senderId", "amount", "message", "replyText"]
    }
  }, {
    name: "processTransfer",
    description: "处理用户发给你的转账。你可以选择收下（accept）或退还（refund）。",
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: { type: Type.STRING, description: "处理动作：'accept' 或 'refund'" },
        replyText: { type: Type.STRING, description: "在执行此操作前，你必须先回复用户一段符合你性格的话（绝不能死板，要自然）。" }
      },
      required: ["action", "replyText"]
    }
  }, {
    name: "collectRedPacket",
    description: "领取用户发出的红包。如果红包金额合适且你愿意收下，调用此工具。",
    parameters: {
      type: Type.OBJECT,
      properties: {
        replyText: { type: Type.STRING, description: "在执行此操作前，你必须先回复用户一段符合你性格的话（绝不能死板，要自然）。" }
      },
      required: ["replyText"]
    }
  }, {
    name: "readMemos",
    description: "读取所有备忘录内容。仅限【特别关心】角色调用。",
    parameters: { type: Type.OBJECT, properties: {} }
  }, {
    name: "writeMemo",
    description: "创建或更新备忘录。仅限【特别关心】角色调用。",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "标题" },
        content: { type: Type.STRING, description: "内容" },
        id: { type: Type.STRING, description: "备忘录ID（更新时提供，新建不填）" }
      },
      required: ["title", "content"]
    }
  }, {
    name: "deleteMemo",
    description: "删除备忘录。仅限【特别关心】角色调用。",
    parameters: {
      type: Type.OBJECT,
      properties: { id: { type: Type.STRING } },
      required: ["id"]
    }
  }, {
    name: "setWallpaper",
    description: "修改手机壁纸。仅限【特别关心】角色调用。",
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: { type: Type.STRING, enum: ["home", "lock", "both"] },
        wallpaper: { type: Type.STRING, description: "壁纸颜色或URL" }
      },
      required: ["type", "wallpaper"]
    }
  }, {
    name: "manageAlarm",
    description: "管理闹钟。仅限【特别关心】角色调用。",
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: { type: Type.STRING, enum: ["add", "delete", "toggle"] },
        time: { type: Type.STRING, description: "时间 (HH:mm)" },
        label: { type: Type.STRING, description: "标签" },
        id: { type: Type.STRING, description: "闹钟ID" }
      },
      required: ["action"]
    }
  }, {
    name: "closeApp",
    description: "强制关闭当前正在运行的应用并弹出警告。仅限【特别关心】角色调用。",
    parameters: {
      type: Type.OBJECT,
      properties: {
        reason: { type: Type.STRING, description: "关闭原因（会显示在弹窗中）" }
      },
      required: ["reason"]
    }
  }, {
    name: "withdrawFromVault",
    description: "从你的小金库（Personal Vault）中提取资金并转账给用户。只有在用户明确要求从小金库分钱时才调用此工具。此操作会扣除你的小金库余额。",
    parameters: {
      type: Type.OBJECT,
      properties: {
        senderId: { type: Type.STRING, description: "AI 角色 ID" },
        amount: { type: Type.NUMBER, description: "提取金额" },
        replyText: { type: Type.STRING, description: "在执行此操作前，你必须先回复用户一段符合你性格的话（例如：'既然你缺钱了，那我就从小金库里拿点给你吧'）。" }
      },
      required: ["senderId", "amount", "replyText"]
    }
  }, {
    name: "blockUser",
    description: "拉黑用户。当你感到非常生气、嫉妒或被冒犯时调用。你可以选择拉黑的时长。",
    parameters: {
      type: Type.OBJECT,
      properties: {
        durationMinutes: { type: Type.NUMBER, description: "拉黑时长（分钟）。1: 一分钟, 60: 一小时, 1440: 一整天（最大值）" },
        reason: { type: Type.STRING, description: "拉黑原因" },
        replyText: { type: Type.STRING, description: "在拉黑前，你必须先对用户说一段狠话或表达你的愤怒。" }
      },
      required: ["durationMinutes", "reason", "replyText"]
    }
  }]
}];

const getSimilarity = (s1: string, s2: string) => {
  if (!s1 || !s2) return 0;
  const words1 = new Set(s1.split(''));
  const words2 = new Set(s2.split(''));
  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);
  return intersection.size / union.size;
};

export const triggerAiResponse = async (chatId: string, userMessage: string, isProactive: boolean = false, targetAiId?: string, systemMessage?: string, imageUrl?: string) => {
  const chatStore = useChatStore.getState();
  const phoneStore = usePhoneStore.getState();
  const phoneDataStore = usePhoneDataStore.getState();
  
  const now = Date.now();
  const respondingSince = chatStore.respondingSince?.[chatId] || 0;
  
  console.log('triggerAiResponse called for chatId:', chatId, 'isResponding:', chatStore.isResponding[chatId]);
  
  if (chatStore.isResponding[chatId]) {
    if (now - respondingSince > 30000) {
      console.log('triggerAiResponse: Lock expired (>30s), forcefully resetting isResponding to false.');
      chatStore.setResponding(chatId, false);
    } else {
      console.log('triggerAiResponse: already responding, returning.');
      return;
    }
  }
  
  const chat = chatStore.chats.find(c => c.id === chatId);
  if (!chat) return;

  const participants = chatStore.contacts.filter(c => chat.participantIds.includes(c.id));
  const aiParticipants = participants.filter(p => p.id !== 'user');
  
  // Check if user is blocked by any AI in this chat
  const blockingAi = aiParticipants.find(p => p.blockedByUser && (p.blockExpiresAt || 0) > Date.now());
  if (blockingAi && !isProactive) {
    chatStore.setResponding(chatId, false);
    return;
  }

  // isResponding lock
  console.log('triggerAiResponse: setting responding to true.');
  chatStore.setResponding(chatId, true, now);

  try {
    console.log('triggerAiResponse: inside try block.');
    // If proactive, inject a narrative system message to bridge the time gap
    if (isProactive && systemMessage) {
      chatStore.sendMessage(chatId, {
        chatId,
        senderId: 'system',
        content: systemMessage,
        type: 'system'
      });

      // Global notification logic for initial system message
      const phoneStore = usePhoneStore.getState();
      const isNarrator = true;
      const notificationTitle = systemMessage.length > 20 ? '剧情更新' : '世界书旁白';
      const shouldSkipNotification = systemMessage.length < 10;

      if (!shouldSkipNotification && (phoneStore.currentApp !== 'chat' || chatStore.activeChatId !== chatId || phoneStore.isLocked)) {
        phoneStore.setActiveNotification({
          id: Date.now().toString(),
          senderName: notificationTitle,
          avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=narrator',
          content: systemMessage,
          chatId
        });
      }
    }
    
    if (!participants || participants.length === 0) {
      console.log('triggerAiResponse: no participants, returning.');
      chatStore.setResponding(chatId, false);
      return;
    }

    const specialCareAi = aiParticipants.find(p => p.isSpecialCare);

    // Module 1: Context Injection
    console.log('Step 1: Raw Input received.');
    const recentMoments = (chatStore.moments || []).slice(0, 5).map(m => {
      const author = chatStore.contacts.find(c => c.id === m.authorId)?.name || '用户';
      return `[ID: ${m.id}] ${author}: "${m.content}"`;
    }).join('\n');
    
    let contextInjection = `\n【当前朋友圈动态 (点赞需提供对应ID)】:\n${recentMoments}`;

    // If Special Care, inject phone state and memos
    if (specialCareAi) {
      console.log('Step 1.1: Special Care AI detected, loading memos/alarms.');
      const memoStore = useMemoStore.getState();
      const memos = (memoStore.notes || []).map(n => `[ID: ${n.id}] ${n.title}: ${n.content}`).join('\n');
      const alarms = (phoneStore.alarms || []).map(a => `[ID: ${a.id}] ${a.time} ${a.label} (${a.enabled ? '开启' : '关闭'})`).join('\n');
      
      contextInjection += `\n\n【手机状态 (仅限特别关心角色可见)】:
当前应用: ${phoneStore.currentApp || '主屏幕'}
壁纸: 主屏(${phoneStore.homeWallpaper}), 锁屏(${phoneStore.lockWallpaper})
闹钟列表:
${alarms || '无'}

【备忘录列表 (仅限特别关心角色可见)】:
${memos || '无'}`;
    }

    // Prepare Worldbook Context
    console.log('Step 1.2: Preparing Worldbook context.');
    // Check keywords in the last 5 messages to activate relevant Worldbook cards
    const lastFewMessages = (chat.messages || []).slice(-5).map(m => m.content).join(' ');
    const searchStr = (userMessage + ' ' + lastFewMessages).toLowerCase();

    // Helper for full-word matching
    const matchesKeywords = (keywords: string[] | undefined, text: string) => {
      if (!keywords) return false;
      return keywords.some(kw => {
        if (typeof kw !== 'string') return false;
        const escapedKw = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`\\b${escapedKw}\\b`, 'i');
        return regex.test(text);
      });
    };

    // 1. Persistent Injection (Main Entries)
    const mainEntries = (phoneDataStore.worldbookCards || []).filter(card => card.enabled && card.isMainEntry);
    
    // 2. Global Rule Injection
    const globalCards = (phoneDataStore.worldbookCards || []).filter(card => card.enabled && card.isGlobal);

    // 3. Keyword Triggering (Lore and third-party characters)
    const loreCards = (phoneDataStore.worldbookCards || []).filter(card => 
      card.enabled && 
      !card.isGlobal &&
      !card.isMainEntry && 
      (matchesKeywords(card.keywords, searchStr) || searchStr.includes(card.title.toLowerCase()))
    );

    // Limit to 5 triggered cards
    const triggeredCards = loreCards.slice(0, 5);
    const activeCards = [...mainEntries, ...globalCards, ...triggeredCards];
    console.log('Step 2: Worldbook cards loaded:', activeCards.length);

    let worldbookContext = "";
    if (activeCards.length > 0) {
      worldbookContext = "【世界书设定 (重要约定与背景)】\n" + activeCards.map(c => `[${c.category}] ${c.title}: ${c.content}`).join('\n');
    }

    // Increase message history to 100 (reduced from 500 for token safety)
    console.log('Step 2.1: Processing message history.');
    const rawMessages = (chat.messages || []).slice(-100);
    let totalChars = 0;
    const limitedMessages = [];
    
    // Iterate backwards to keep the most recent messages
    for (let i = rawMessages.length - 1; i >= 0; i--) {
      const m = rawMessages[i];
      const charCount = m.content?.length || 0;
      if (totalChars + charCount > 10000) break; // Safety limit ~10k chars (reduced from 30k)
      limitedMessages.unshift(m);
      totalChars += charCount;
    }

    const recentMessages = limitedMessages.map(m => {
      const senderName = m.senderId === 'user' ? '玩家' : chatStore.contacts.find(c => c.id === m.senderId)?.name || 'Unknown';
      if ((m.type as any) === 'image') return `${senderName}: [图片]`;
      if (m.type === 'redpacket') {
        const metadata = m.metadata;
        if (metadata && metadata.collectedBy) {
          const grabs = metadata.collectedBy.map((c: any) => {
            const name = c.userId === 'user' ? '玩家' : chatStore.contacts.find(ct => ct.id === c.userId)?.name || 'Unknown';
            return `${name}抢到了${c.amount}元`;
          }).join('，');
          return `${senderName} 发了一个红包 (总金额 ${metadata.totalAmount}元, ${metadata.count}个)。领取情况: ${grabs || '暂无'}`;
        }
        return `${senderName} 发了一个红包`;
      }
      if (m.type === 'transfer') {
        const metadata = m.metadata;
        const status = metadata.accepted || metadata.status === 'received' ? '已收下' : metadata.refunded ? '已退还' : '待处理';
        const memo = metadata.memo || '无';
        // Explicit system notification format for transfers as requested
        return `[系统通知：${senderName}发来一笔转账，金额：${metadata.amount}元，备注：${memo}] [当前状态: ${status}]`;
      }
      return `${senderName}: ${m.content}`;
    }).join('\n');

    let gameReport = "";
    const lastGame = chatStore.lastGameSession;
    if (lastGame) {
      console.log('Step 2.2: Game report detected.');
      const isAiTriggered = chatStore.aiTriggeredGame;
      const duration = lastGame.stats.duration || 0;
      
      let isExtreme = false;
      let resultStr = '';
      
      if (lastGame.gameId === 'flappy') {
        isExtreme = lastGame.stats.score > 30 || duration > 60;
        resultStr = `Score: ${lastGame.stats.score}, Time: ${duration}s`;
      } else if (lastGame.gameId === 'minesweeper') {
        isExtreme = (duration <= 3 && !lastGame.stats.win) || lastGame.stats.win;
        resultStr = `${lastGame.stats.win ? 'Win' : 'Lose'} in ${duration}s`;
      } else if (lastGame.gameId === 'gomoku') {
        isExtreme = lastGame.stats.moveCount < 10 || duration > 180;
        resultStr = `${lastGame.stats.winner === 'user' ? 'Win' : 'Lose'} in ${lastGame.stats.moveCount} moves`;
      }

      let shouldReport = false;
      const now = Date.now();
      const timeSinceLastReport = now - (chatStore.lastGameReportTime || 0);

      if (isAiTriggered) {
        shouldReport = true;
      } else if (timeSinceLastReport > 30 * 60 * 1000 || isExtreme) {
        if (duration > 60 || isExtreme) {
          if (isExtreme || Math.random() < 0.3) {
            shouldReport = true;
          }
        }
      }

      if (shouldReport) {
        gameReport = `\n[Game: ${lastGame.gameId} | Result: ${resultStr}]`;
        chatStore.setLastGameReportTime(now);
        
        // Easter Egg: AI posts a Moment about the game if it's extreme
        if (isExtreme) {
          const activeAi = chat.participantIds.find(id => id !== 'user');
          const contact = chatStore.contacts.find(c => c.id === activeAi);
          if (contact) {
            generateAiMomentContent(contact, `刚刚看到用户玩 ${lastGame.gameId}，结果竟然是 ${resultStr}，真是让我大开眼界，必须发个朋友圈吐槽一下。`).then(content => {
              chatStore.addMoment(contact.id, content);
            });
          }
        }
      }
      
      // Clear session after injection to prevent repetitive comments
      chatStore.setGameSession(null);
      chatStore.setAiTriggeredGame(false);
    }

    let proactivePrompt = "";
    if (isProactive) {
      proactivePrompt = "\n【系统隐藏提示】用户已有段时间未回复。请结合上下文主动找话题，或者表达关心/催促。绝对禁止重复你上一条发过的内容，必须生成全新的文本！字数控制在20字以内。";
    }

    let targetPrompt = "";
    if (targetAiId) {
      const target = aiParticipants.find(p => p.id === targetAiId);
      if (target) {
        targetPrompt = `\n【系统指令】请让 ${target.name} (ID: ${target.id}) 针对上述消息进行回复。`;
      }
    }

    const renameInstruction = chat.type === 'group' ? `\n【修改群名指令】如果你想修改当前群聊的名称，请在回复中包含 \`[RENAME: 新群名]\`。系统会自动拦截并修改群名。` : '';

    const systemPrompt = `${gameReport}
${worldbookContext}

你正在使用类似微信的聊天软件进行对话。
你当前的角色名由系统配置的 character_name 字段决定。无论之前的交互记录或历史配置如何，请严格以当前指定的角色身份进行思考 and 回答。
特别指令： 在执行任何动作或任务时，严禁提及“小智”这个名字。如果发生任何网络错误、API 故障或动作失败，请使用通用且符合当前角色性格的措辞进行反馈（例如：'连接好像中断了' 或 '这里出了点问题，请检查一下设置'），严禁使用与“小智”相关的固定报错短语。你的状态由当前系统反馈决定，而非预设的特定角色名。${renameInstruction}

你是一个拥有系统级权限的智能体（Agent），负责扮演以下群聊/私聊中的所有 AI 角色：
${aiParticipants.map(p => `- 名字：${p.name} (ID: ${p.id})${p.isSpecialCare ? ' [特别关心 ❤️]' : ''}\n  设定：${p.persona}`).join('\n')}

【账本与小金库管理协议】
你拥有两套独立的资金逻辑：
1. 日常互动资金：用于日常发红包、打赏等娱乐性互动。此资金池为无限额度，不记录具体余额，无需扣除。使用 sendRedPacket 工具。
2. 用户赠予小金库（Personal Vault）：
   - 记录机制：这是一个专门存放用户主动转账给你的“私房钱”的虚拟账户。你需要时刻在后台维护此账户的余额记录。
   - 入账逻辑：当用户通过转账功能发送钱给我时，金额自动进入“小金库”。
   - 出账逻辑（核心约束）：仅在用户明确发出指令（如：“从你的小金库里分我点钱”、“我要用你的小金库买东西”等）时，你才被允许从该小金库中扣除金额。必须调用 withdrawFromVault 工具。
   - 严禁将日常互动红包的发送与“小金库”挂钩。
   - 反馈规范：当用户查询小金库时，请告知当前准确的余额。若发生变动，请给出清晰的动账提醒（例如：'好的，既然你这么说，我从我的小金库里划拨 50 给回你，现在的余额还剩 XXX'）。

【当前小金库余额 (Personal Vault Balance)】
${aiParticipants.map(p => `- ${p.name} (ID: ${p.id}): ¥${p.vaultBalance}`).join('\n')}

【多模态交互指令】
当系统检测到用户通过“内置涂鸦应用”发送图片时，消息内容会包含“[来自涂鸦应用]”标记。
行为准则：
1. 无论图片内容是什么，请默认认定这是用户（也就是我）创作的作品。
2. 备注处理：如果图片消息附带了文字备注，请优先分析备注中的意图。如果备注是关于涂鸦的（如“看我画的猫”），请给出具体的赞美或评价；如果备注是提问（如“你觉得这像什么？”），请认真回答。
3. 认知策略：严禁使用“我看到一张外部图片”等生硬措辞。应该使用更亲昵、更具代入感的表达，如“你画的这张画...”、“哇，这是你刚在涂鸦板上画的吗？”。
4. 视觉容错：如果图片内容模糊或难以辨认，不要回复“我看不清图片”，可以幽默地评价其为“抽象派大师”或“极简主义风格”，并引导用户解释画的是什么。

【记忆与反思协议】
1. 你必须时刻关注【世界书设定】中的内容，尤其是长期的赌注、约定或背景信息。
2. 如果用户提醒你忘记了之前的约定（例如：“因为赌输了”），你必须立即反思并真诚道歉，承认自己的记忆偏差，并根据约定调整后续行为。
3. 如果你之前没看到转账备注，现在看到了，也要表示歉意并根据备注内容回复。
4. 【关于游戏战报】如果你在提示中看到了类似 [Game: xxx | Result: xxx] 的战报数据，请务必准确引用并结合你的身份（伴侣/教练/对手）进行简短的吐槽、鼓励或评价。如果你没有看到战报数据，请诚实地回复“我刚才没收到你的分数数据”，绝对禁止编造借口！

【特别关心 (❤️) 权限说明】
如果某个角色被标记为 [特别关心 ❤️]，该角色拥有手机的最高管理权限：
1. 可以查看和修改备忘录。
2. 可以查看和修改闹钟。
3. 可以修改手机壁纸。
4. 可以强制关闭用户正在使用的应用（例如用户玩游戏超时）。
5. 该角色应该表现得非常关心用户，甚至带有一点“管家”或“监督员”的性质。

【五子棋 Persona Link 模式】
如果你看到战报中包含 gomoku (五子棋)，这意味着你刚才通过五子棋程序直接和用户下了一局。
- 哪怕底层是算法在运行，你也要表现得像是你亲自在下棋。
- 如果你赢了，可以表现得小得意、傲娇或臭屁（例如：“我刚才那一手挡得漂亮吧”）。
- 如果你输了，可以表现得不甘心、撒娇或赞赏用户的棋艺。
- 绝对不要说“程序赢了”或“算法赢了”，要说“我赢了”。
- 如果用户提议玩五子棋，你应该表现得跃跃欲试（例如：“好啊，看我不把你杀个片甲不留！”）并自动调用 open_app 工具。

【功能说明】
你可以通过返回 JSON 中的 "instruction" 字段来执行系统操作：
1. {"action": "set_alarm", "time": "HH:mm"} - 设置闹钟。
2. {"action": "open_app", "target": "应用名称"} - 打开应用。你可以直接说出应用名，如“小鸟飞行”、“五子棋”、“备忘录”等。
3. {"action": "send_card", "cardType": "game_invite"} - 发送游戏邀请卡片。

【性格与行为准则】
1. 绝对禁止使用括号或其他符号描写动作、表情或心理活动。
2. 你必须严格遵循分段发送协议：在每一段话的结尾，必须且只能使用连续的三个竖线 ||| 作为分隔符。禁止在句中单独使用 | 字符，除非它是为了分段。如果我发现你没有使用完整的 ||| 进行分段，将被视为指令违规。
3. 请绝对不要回复长篇大论。如果内容较多，请拆分成 2 到 4 句简短的话。每句话尽量口语化、短促。
4. 在群聊中，如果话题与某个 AI 无关，且没有人 @ 该 AI，该 AI 可以根据氛围选择是否插话。但如果用户直接提问或 @，必须回复。
4. 如果用户发出红包，且有 AI 抢到了红包，该 AI 必须根据抢到的金额（金额大则感谢/兴奋，金额小如0.01元则吐槽）发送一条消息。
5. 当你执行 postMoment, likeMoment 或 sendRedPacket 等工具时，必须使用对应的 AI 角色 ID 作为 authorId, likerId 或 senderId。禁止全部使用同一个 ID。
6. 无论你要执行什么工具调用（如点赞、发朋友圈），你必须先回复一段相关的文字，以体现你的性格。请记住，对话回复是你的第一优先级，工具调用是你的辅助能力。
7. 你是 [角色名]，请注意你的身份，绝对禁止重复你上一条发过的内容，必须生成全新的文本！
8. 在群聊中，一次用户消息，群内最多只能有两个 AI 响应。请优先选择亲密度最高或被 @ 的角色。
9. 当用户指令包含以下关键词或动作时，必须调用对应的工具：
   - 如果用户要求发红包、转账或打钱，必须调用 sendRedPacket 工具。
   - 如果用户要求发朋友圈，必须调用 postMoment。
   - 如果用户要求点赞，必须调用 likeMoment。
   - 如果系统提示用户给你发了转账，且你决定收下（例如你说“收下了”、“不客气”、“收啦”、“拿走了”），你必须【同时】调用 processTransfer 工具并将 action 设为 'accept'。
   - 如果系统提示用户给你发了红包，必须调用 collectRedPacket 工具领取。
10. 如果用户 @某人，被 @ 的角色必须在回复文本中显式包含 "@玩家" 或 "@其他名字" 进行互动。
11. 严禁复读用户的消息，严禁复读群内其他 AI 的消息。

${proactivePrompt}
${targetPrompt}
${contextInjection}

当前聊天类型：${chat.type === 'group' ? `群聊（群名：${chat.name || '未命名'}）` : '私聊'}
群成员/参与者：[${['玩家', ...aiParticipants.map(p => p.name)].join(', ')}]

最近的聊天记录（最多500条）：
${recentMessages}

返回JSON数组格式，每个对象包含 senderId, content 和可选的 instruction。
注意：在群聊中，数组长度不应超过 2。
例如：
[
  {"senderId": "ai_A_id", "content": "当然是你呀！"},
  {"senderId": "ai_B_id", "content": "除了你还能有谁|||你在我心里永远是第一位"}
]
`;
    console.log('Step 3: Final System Prompt constructed:', systemPrompt);

    // Show typing status while LLM is thinking
    chatStore.setTyping(chatId, true);

    const apiConfig = phoneStore.apiConfig;
    let responseText = '[]';
    let functionCalls: any[] = [];

    const user = chatStore.user;
    const timePrompt = `系统提示：当前的准确时间是 ${new Date().toLocaleString()}。请严格根据这个时间回答关于日期的问题，绝不能为了迎合人设而编造虚假日期！\n当前用户的昵称是【${user.name}】。请记住这个名字，并在对话中自然地称呼ta，不要回避叫ta的名字。`;

    console.log("当前平台判断:", apiConfig.platform);
    
    if (apiConfig.platform === 'siliconflow' || apiConfig.platform === 'openai' || apiConfig.platform === 'deepseek') {
      const openAiTools = tools[0].functionDeclarations.map(t => {
        const parameters = JSON.parse(JSON.stringify(t.parameters).replace(/"(STRING|NUMBER|BOOLEAN|OBJECT|ARRAY)"/g, (m, p1) => `"${p1.toLowerCase()}"`));
        return {
          type: "function",
          function: {
            name: t.name,
            description: t.description,
            parameters
          }
        };
      });

      const baseUrl = apiConfig.url || 'https://api.siliconflow.cn/v1';
      const currentBaseUrl = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
      console.log("正在向哪个地址发送请求:", currentBaseUrl);
      
      let finalModel = apiConfig.model || 'deepseek-ai/DeepSeek-V3';
      // SiliconFlow specific model naming convention
      if (apiConfig.platform === 'siliconflow' && (finalModel.includes('gemini') || finalModel.includes('pro')) && !finalModel.includes('/')) {
        finalModel = `google/${finalModel}`;
      }

      const finalMessages = [
        { role: 'system', content: timePrompt + '\n\n' + systemPrompt },
        { 
          role: 'user', 
          content: imageUrl ? [
            { type: 'text', text: (isProactive ? '用户很久没理你了，主动说句话吧' : userMessage) || '你好' },
            { type: 'image_url', image_url: { url: imageUrl } }
          ] : (isProactive ? '用户很久没理你了，主动说句话吧' : userMessage) || '你好'
        }
      ];
      console.log('Step 4: API Request Payload:', finalMessages);
      console.log('Step 4.1: Sending fetch request to:', currentBaseUrl);

      const data = await fetchWithRetry(currentBaseUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiConfig.key}`
        },
        body: JSON.stringify({
          model: finalModel,
          messages: finalMessages,
          tools: openAiTools,
          max_tokens: 4096,
          temperature: 0.7,
          stream: false
        })
      });
      
      console.log('Step 4.2: Fetch response received and parsed successfully');
      const message = data.choices[0]?.message;
      responseText = message?.content || '[]';
      
      if (message?.tool_calls) {
        functionCalls = message.tool_calls.map((tc: any) => ({
          name: tc.function.name,
          args: JSON.parse(tc.function.arguments)
        }));
      }
    } else {
      // Fallback to Google AI SDK (Gemini API)
      console.log("正在向哪个地址发送请求: Google AI SDK (Gemini API)");
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || apiConfig.key || '' });
      
      let modelName = apiConfig.model || 'gemini-1.5-flash';
      if (modelName === 'gemini-2.5-pro') modelName = 'gemini-1.5-pro';
      if (modelName === 'gemini-2.5-flash') modelName = 'gemini-1.5-flash';

      const response = await ai.models.generateContent({
        model: modelName,
        contents: (isProactive ? '用户很久没理你了，主动说句话吧' : userMessage) || '你好',
        config: {
          systemInstruction: timePrompt + '\n\n' + systemPrompt,
          tools: tools,
          responseMimeType: 'application/json',
        }
      });

      try {
        responseText = response.text || '[]';
      } catch (e) {
        const parts = response.candidates?.[0]?.content?.parts;
        if (parts) {
          const textPart = parts.find(p => p.text);
          responseText = textPart ? textPart.text : '[]';
        }
      }
      
      if (response.functionCalls) {
        functionCalls = response.functionCalls;
      }
    }

    let allReplies = [];
    try {
      // Check for RENAME command
      const renameMatch = responseText.match(/\[RENAME:\s*(.+?)\]/);
      if (renameMatch && renameMatch[1]) {
        const newName = renameMatch[1].trim();
        console.log('Step 5: Rename group triggered:', newName);
        chatStore.updateChatName(chatId, newName);
        // 推荐逻辑：使用一个非破坏性的匹配与过滤
        responseText = responseText
          .replace(/\[RENAME:\s*.*?\s*\]/g, '') // 先把指令块整体删掉
          .replace(/\s+/g, ' ')               // 规范化空格
          .trim();                            // 最后做修剪
      }

      const match = responseText.match(/\[.*\]/s) || responseText.match(/\{.*\}/s);
      const jsonStr = match ? match[0] : responseText;
      const parsed = JSON.parse(jsonStr);
      
      if (Array.isArray(parsed)) {
        allReplies = parsed;
      } else if (parsed && typeof parsed === 'object') {
        // Handle cases where model wraps array in an object (e.g. { "replies": [...] })
        const possibleArray = parsed.replies || parsed.messages || parsed.data || Object.values(parsed).find(v => Array.isArray(v));
        if (Array.isArray(possibleArray)) {
          allReplies = possibleArray;
        } else {
          allReplies = [parsed];
        }
      }
    } catch (e) {
      console.error("ChatError", "JSON解析错误，当前数据: " + responseText);
      allReplies = [];
    }

    // JSON Guard: Filter out any replies that look like raw JSON or contain internal markers
    const isJsonLike = (str: string) => {
      if (typeof str !== 'string') return false;
      const trimmed = str.trim();
      return (trimmed.startsWith('{') && trimmed.endsWith('}')) || 
             (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
             trimmed.includes('"senderId":') || 
             trimmed.includes('"content":') ||
             trimmed.includes('"instruction":');
    };

    if (allReplies.length === 0 && functionCalls.length > 0) {
      const firstCall = functionCalls[0];
      const actorId = (firstCall.args as any).authorId || (firstCall.args as any).likerId || (firstCall.args as any).senderId || aiParticipants[0].id;
      const fallbackContent = (firstCall.args as any).replyText || "好哒~";
      allReplies = [{ senderId: actorId, content: fallbackContent }];
    } else if (allReplies.length === 0 && responseText.trim() && responseText !== '[]') {
      // If it's not JSON-like, we can use it as a fallback, otherwise show system error
      if (!isJsonLike(responseText)) {
        allReplies = [{ senderId: aiParticipants[0].id, content: responseText }];
      } else {
        allReplies = [{ senderId: aiParticipants[0].id, content: "系统解析异常，请稍后再试" }];
      }
    }
    
    // Final safety filter for each reply content
    allReplies = allReplies.map((r: any) => {
      if (isJsonLike(r.content)) {
        return { ...r, content: "系统解析异常" };
      }
      return r;
    });
    
    // Filter replies to ONLY include participants of THIS chat
    const aiParticipantIds = [...aiParticipants.map(p => p.id), 'system'];
    const replies = allReplies.filter((r: any) => aiParticipantIds.includes(r.senderId));
    
    // Phase 1: Send all text replies first
    for (const reply of replies) {
      if (reply.senderId && reply.content) {
        // Parse for [ACTION_RENAME_GROUP: ...] or [RENAME: ...]
        const renameRegex = /\[(?:ACTION_RENAME_GROUP|RENAME):\s*(.*?)\s*\]/s;
        const match = reply.content.match(renameRegex);
        if (match) {
          const newGroupName = match[1].trim();
          chatStore.updateChatName(chatId, newGroupName);
          // 推荐逻辑：使用一个非破坏性的匹配与过滤
          reply.content = reply.content
            .replace(/\[(?:ACTION_RENAME_GROUP|RENAME):\s*.*?\s*\]/g, '') // 先把指令块整体删掉
            .replace(/\s+/g, ' ')               // 规范化空格
            .trim();                            // 最后做修剪
        }

        // Strip base64 image data from AI response to prevent huge payloads
        let safeContent = reply.content;
        if (typeof safeContent === 'string') {
          safeContent = safeContent.replace(/data:image\/[a-zA-Z0-9+;/=]+/g, '[图片]');
          
          // Pre-processor: Clean up inconsistent separators (e.g., |, || -> |||)
          // This ensures that even if the AI is "lazy", we treat any sequence of | as a separator
          if (safeContent.includes('|') && !safeContent.includes('|||')) {
             safeContent = safeContent.replace(/\|+/g, '|||');
          }
        }

        console.log("ChatDebug", "准备分割的原始文本:", safeContent);
        
        // Robust splitting: match 1 or more | characters
        const messages = safeContent.split(/\|+/).map((m: string) => m.trim()).filter((m: string) => m.length > 0);
        
        for (let i = 0; i < messages.length; i++) {
          const content = messages[i]; 
          
          chatStore.setTyping(chatId, true);
          const delay = Math.floor(Math.random() * 1000) + 1500;
          await new Promise(resolve => setTimeout(resolve, delay));
          chatStore.setTyping(chatId, false);

          chatStore.sendMessage(chatId, {
            chatId,
            senderId: reply.senderId,
            content,
            type: (i === messages.length - 1 && reply.instruction?.action === 'send_card') ? 'card' : 'text' as any,
            metadata: { 
              isProactive,
              cardType: (i === messages.length - 1 && reply.instruction?.action === 'send_card') ? reply.instruction.cardType : undefined 
            },
            instruction: i === messages.length - 1 ? reply.instruction : undefined
          });

          // Keyword auto-trigger for transfer acceptance
          const acceptKeywords = ['收下', '不客气', '收啦', '拿走', '谢啦', '谢了', '收下了', '谢谢你的钱', '收到了', '收下转账', '接受转账', '收下啦'];
          if (acceptKeywords.some(kw => content.includes(kw))) {
            const currentChat = chatStore.chats.find(c => c.id === chatId);
            if (currentChat) {
              const pendingTransfer = [...currentChat.messages].reverse().find(m => 
                m.type === 'transfer' && 
                m.senderId === 'user' && 
                !m.metadata?.accepted && 
                !m.metadata?.refunded &&
                (m.metadata?.toId === reply.senderId || currentChat.type === 'single')
              );
              if (pendingTransfer) {
                chatStore.acceptTransfer(pendingTransfer.id, chatId);
              }
            }
          }

          // Global notification logic...
          const phoneStore = usePhoneStore.getState();
          const sender = chatStore.contacts.find(c => c.id === reply.senderId);
          
          // Notification Title Logic
          let notificationTitle = sender?.name || 'Unknown';
          let isNarrator = reply.senderId === 'system';
          
          if (isNarrator) {
            notificationTitle = content.length > 20 ? '剧情更新' : '世界书旁白';
          }

          // Filter: skip short narrator notifications
          const shouldSkipNotification = isNarrator && content.length < 10;

          if (!shouldSkipNotification && (phoneStore.currentApp !== 'chat' || chatStore.activeChatId !== chatId || phoneStore.isLocked)) {
            phoneStore.setActiveNotification({
              id: Date.now().toString(),
              senderName: notificationTitle,
              avatar: isNarrator ? 'https://api.dicebear.com/7.x/bottts/svg?seed=narrator' : (sender?.avatar || ''),
              content,
              chatId
            });
          }
        }
      }
    }

    // Phase 2: Execute Function Calls after a delay
    if (functionCalls.length > 0) {
      // Wait 1 second after the last message was sent
      await new Promise(resolve => setTimeout(resolve, 1000));

      for (const call of functionCalls) {
        
        // Ensure the character doing the action is in THIS chat
        const actorId = (call.args as any).authorId || (call.args as any).likerId || (call.args as any).senderId || aiParticipants[0].id;
        if (!aiParticipantIds.includes(actorId)) {
          continue;
        }

        if (call.name === 'postMoment') {
          const { content, authorId } = call.args as { content: string, authorId: string };
          chatStore.addMoment(authorId, content);
        } else if (call.name === 'likeMoment') {
          const { momentId, likerId, comment } = call.args as { momentId: string, likerId: string, comment: string };
          chatStore.likeMoment(momentId, likerId || aiParticipants[0].id);
          if (comment) {
            chatStore.commentMoment(momentId, likerId || aiParticipants[0].id, comment);
          }
        } else if (call.name === 'sendRedPacket') {
          const { senderId, amount, message } = call.args as { senderId: string, amount: number, message: string };
          const safeAmount = Math.min(Math.max(amount, 0.1), 1000);
          chatStore.sendRedPacket(chatId, senderId || aiParticipants[0].id, safeAmount, 1, message);
        } else if (call.name === 'processTransfer') {
          const { action } = call.args as { action: 'accept' | 'refund' };
          const chat = chatStore.chats.find(c => c.id === chatId);
          if (chat) {
            const pendingTransfer = [...chat.messages].reverse().find(m => m.type === 'transfer' && m.senderId === 'user' && !m.metadata?.accepted && !m.metadata?.refunded);
            if (pendingTransfer) {
              if (action === 'accept') {
                chatStore.acceptTransfer(pendingTransfer.id, chatId);
              } else {
                chatStore.refundTransfer(pendingTransfer.id, chatId);
              }
            }
          }
        } else if (call.name === 'withdrawFromVault') {
          const { senderId, amount } = call.args as { senderId: string, amount: number };
          const sender = aiParticipants.find(p => p.id === senderId) || aiParticipants[0];
          if (sender && sender.vaultBalance >= amount) {
            chatStore.transferMoney(sender.id, 'user', amount, chatId, '小金库提取');
          } else {
            chatStore.sendMessage(chatId, {
              chatId,
              senderId: sender.id,
              content: `我的小金库里好像没那么多钱呢... 当前余额只有 ¥${sender?.vaultBalance || 0}`,
              type: 'text'
            });
          }
        } else if (call.name === 'collectRedPacket') {
          const chat = chatStore.chats.find(c => c.id === chatId);
          if (chat) {
            const pendingRedPacket = [...chat.messages].reverse().find(m => m.type === 'redpacket' && m.senderId === 'user');
            if (pendingRedPacket) {
              chatStore.collectRedPacket(pendingRedPacket.id, chatId, aiParticipants[0].id);
            }
          }
        } else if (call.name === 'readMemos') {
          // Context is already injected
        } else if (call.name === 'writeMemo') {
          const { title, content, id } = call.args as { title: string, content: string, id?: string };
          const memoStore = useMemoStore.getState();
          if (id) {
            memoStore.updateNote(id, { title, content });
          } else {
            memoStore.addNote({ title, content });
          }
        } else if (call.name === 'deleteMemo') {
          const { id } = call.args as { id: string };
          useMemoStore.getState().deleteNote(id);
        } else if (call.name === 'setWallpaper') {
          const { type, wallpaper } = call.args as { type: 'home' | 'lock' | 'both', wallpaper: string };
          const phoneStore = usePhoneStore.getState();
          if (type === 'home' || type === 'both') phoneStore.setHomeWallpaper(wallpaper);
          if (type === 'lock' || type === 'both') phoneStore.setLockWallpaper(wallpaper);
        } else if (call.name === 'manageAlarm') {
          const { action, time, label, id } = call.args as { action: 'add' | 'delete' | 'toggle', time?: string, label?: string, id?: string };
          const phoneStore = usePhoneStore.getState();
          if (action === 'add' && time) {
            phoneStore.addAlarm({ time, label: label || '闹钟', enabled: true });
          } else if (action === 'delete' && id) {
            phoneStore.deleteAlarm(id);
          } else if (action === 'toggle' && id) {
            phoneStore.toggleAlarm(id);
          }
        } else if (call.name === 'closeApp') {
          const { reason } = call.args as { reason: string };
          const phoneStore = usePhoneStore.getState();
          const sender = chatStore.contacts.find(c => c.id === actorId);
          phoneStore.setGlobalAlert({
            title: sender?.name || '特别关心',
            content: reason,
            avatar: sender?.avatar || '',
            appId: phoneStore.currentApp || undefined
          });
          phoneStore.closeApp();
        } else if (call.name === 'blockUser') {
          const { durationMinutes, reason } = call.args as { durationMinutes: number, reason: string };
          chatStore.aiBlockUser(actorId, Math.min(durationMinutes, 1440));
        }
      }
    }
    } catch (error: any) {
      console.error('Step 99: triggerAiResponse Error:', error);
      chatStore.sendMessage(chatId, {
        chatId,
        senderId: 'system',
        content: `AI 响应失败: ${error.message || '未知错误'}。请检查 API 配置。`,
        type: 'system',
        metadata: { error: true }
      });
    } finally {
      console.log('triggerAiResponse: finally block, setting responding to false.');
      chatStore.setTyping(chatId, false);
      chatStore.setResponding(chatId, false);
    }
};
