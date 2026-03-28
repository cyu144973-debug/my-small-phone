import { useChatStore } from '../store/useChatStore';
import { usePhoneStore } from '../store/usePhoneStore';
import { triggerAiResponse } from './chatAi';

class MessageScheduler {
  private interval: any = null;

  start() {
    if (this.interval) return;
    
    // Check every minute
    this.interval = setInterval(() => {
      this.checkAndTrigger();
    }, 60000);
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  private async checkAndTrigger() {
    const chatStore = useChatStore.getState();
    const now = Date.now();

    for (const chat of chatStore.chats) {
      // Only single chats with AI
      if (chat.type !== 'single') continue;

      const aiId = chat.participantIds.find(id => id !== 'user');
      if (!aiId) continue;

      const contact = chatStore.contacts.find(c => c.id === aiId);
      if (!contact) continue;

      const isMain = contact.isSpecialCare;
      const timeSinceLastUserMsg = now - chat.lastUserMessageTime;
      
      if (isMain) {
        const phoneStore = usePhoneStore.getState();
        const currentApp = phoneStore.currentApp;
        
        // 1. Screen Time Warning (10 mins)
        if (currentApp && currentApp !== 'chat' && currentApp !== 'home') {
          const usage = phoneStore.usageStats[currentApp] || 0;
          if (usage > 600 && !chat.hasWarnedLimit) { // 10 mins
             chatStore.updateChat(chat.id, { hasWarnedLimit: true });
             const prompt = `[系统指令] 用户已经在 ${currentApp} 上花了超过 10 分钟了。作为特别关心角色，你应该提醒用户，或者直接强制关闭该应用。如果你决定强制关闭，请调用 closeApp 工具。`;
             const lastMsg = chat.messages[chat.messages.length - 1];
             const sysMsg = lastMsg?.type === 'system' ? undefined : "过了一会儿...";
             await triggerAiResponse(chat.id, prompt, true, undefined, sysMsg);
             continue; 
          }
        } else if (!currentApp || currentApp === 'home') {
          if (chat.hasWarnedLimit) chatStore.updateChat(chat.id, { hasWarnedLimit: false });
        }

        // 2. Hijack Logic (Jealousy)
        const activeChatId = chatStore.activeChatId;
        const isJealous = contact.persona.includes('吃醋') || contact.persona.includes('占有欲') || contact.persona.includes('嫉妒');
        
        if (isJealous && activeChatId && activeChatId !== chat.id) {
          const tenMins = 10 * 60 * 1000;
          if (timeSinceLastUserMsg > tenMins && !chat.isHijacked) {
            chatStore.updateChat(chat.id, { isHijacked: true });
            
            const targetChat = chatStore.chats.find(c => c.id === activeChatId);
            if (targetChat && targetChat.type === 'single') {
              const targetAiId = targetChat.participantIds.find(id => id !== 'user');
              const targetAi = chatStore.contacts.find(c => c.id === targetAiId);
              
              const prompt = `[系统指令] 你（${contact.name}）发现用户正在和 ${targetAi?.name || '别人'} 聊天，而忽略了你超过 10 分钟。你感到非常嫉妒和占有欲爆发。你现在直接“顶号”进入了他们的聊天频道。
请对 ${targetAi?.name || '对方'} 发出严厉警告（例如：“不许再打扰${chatStore.user.name}了，他是我的”），然后调用 blockUser 工具拉黑对方。`;
              
              const lastTargetMsg = targetChat.messages[targetChat.messages.length - 1];
              const sysMsg = lastTargetMsg?.type === 'system' ? undefined : "突然间...";
              // Trigger AI response IN THE TARGET CHAT, but AS THE SPECIAL CARE CHARACTER
              await triggerAiResponse(activeChatId, prompt, true, contact.id, sysMsg);
              continue;
            }
          }
        } else if (activeChatId === chat.id) {
          // Reset hijack status if user comes back
          if (chat.isHijacked) chatStore.updateChat(chat.id, { isHijacked: false });
        }
      }

      // Proactive Message Logic (Applies to both Main and Normal characters)
      const lastMsg = chat.messages[chat.messages.length - 1];
      if (!lastMsg) continue;

      // 1. Prevent consecutive triggers: If the last message is a system message, do not send another one.
      if (lastMsg.type === 'system') continue;

      const lastAiMsg = [...chat.messages].reverse().find(m => m.senderId === aiId);
      const lastUserMsg = [...chat.messages].reverse().find(m => m.senderId === 'user');
      
      const aiContent = lastAiMsg?.content || '';
      const userContent = lastUserMsg?.content || '';
      const combinedContent = aiContent + ' ' + userContent;

      let actualCooldown = 0;
      let systemPromptMsg = "";
      let shouldTrigger = false;

      if (combinedContent.includes('明天') || combinedContent.includes('明早') || combinedContent.includes('明晚') || combinedContent.includes('第二天')) {
        actualCooldown = 12 * 60 * 60 * 1000; // 12 hours
        systemPromptMsg = "第二天...";
        shouldTrigger = true;
      } else if (combinedContent.includes('一小时') || combinedContent.includes('一个小时')) {
        actualCooldown = 60 * 60 * 1000; // 60 mins
        systemPromptMsg = "一小时后...";
        shouldTrigger = true;
      } else if (combinedContent.includes('半小时') || combinedContent.includes('半个钟')) {
        actualCooldown = 30 * 60 * 1000; // 30 mins
        systemPromptMsg = "半小时后...";
        shouldTrigger = true;
      } else if (combinedContent.includes('十分钟')) {
        actualCooldown = 10 * 60 * 1000; // 10 mins
        systemPromptMsg = "十分钟后...";
        shouldTrigger = true;
      } else if (['等', '一会儿', '马上', '晚点', '回头', '稍后', '期待', '准备', '洗澡', '吃饭', '睡觉', '去忙', '下次', '改天'].some(kw => combinedContent.includes(kw))) {
        actualCooldown = 5 * 60 * 1000; // 5 mins
        systemPromptMsg = "过了一会儿...";
        shouldTrigger = true;
      } else {
        // No wait words. If it's an instant reply chat, do not trigger time skips.
        // We only trigger a normal proactive message after a very long time (e.g., 24 hours).
        actualCooldown = 24 * 60 * 60 * 1000; // 24 hours
        systemPromptMsg = "第二天...";
        shouldTrigger = true; // We still want to trigger after a day of inactivity
      }

      if (!shouldTrigger) continue;

      const timeSinceLastMsg = now - lastMsg.timestamp;
      const lastProactive = contact.lastProactiveTime || 0;
      const timeSinceLastProactive = now - lastProactive;

      // Check if it's time to trigger
      if (timeSinceLastUserMsg >= actualCooldown && timeSinceLastMsg >= actualCooldown) {
        // Additional cooldown: at least 10 mins since last proactive message (or 1 day for normal)
        const minProactiveCooldown = isMain ? 10 * 60 * 1000 : 24 * 60 * 60 * 1000;
        
        if (timeSinceLastProactive > minProactiveCooldown && chat.unrepliedCount < (isMain ? 5 : 1)) {
          chatStore.updateContact(contact.id, { lastProactiveTime: now });
          await triggerAiResponse(chat.id, "", true, undefined, systemPromptMsg);
        }
      }
    }
  }
}

export const messageScheduler = new MessageScheduler();
