import React, { useState, useRef, useEffect } from 'react';
import { useChatStore, Message } from '../../store/useChatStore';
import { triggerAiResponse } from '../../utils/chatAi';
import { ChevronLeft, Send, Plus, Users, Edit2, X, Gamepad2, Bell, Star, Shield, ShieldOff, AlertCircle } from 'lucide-react';
import { useTranslation } from '../../utils/i18n';
import { usePhoneStore } from '../../store/usePhoneStore';
import { usePhoneDataStore } from '../../store/usePhoneDataStore';

import { AppHeader } from '../../components/AppHeader';
import { PaymentForm } from '../../components/PaymentForm';

import { RedPacketCard } from '../../components/RedPacketCard';
import { TransferCard } from '../../components/TransferCard';

const APP_MAP: Record<string, string> = {
  '小鸟飞行': 'flappy',
  'flappy': 'flappy',
  'flappy bird': 'flappy',
  '五子棋': 'gomoku',
  'gomoku': 'gomoku',
  '下棋': 'gomoku',
  '对弈': 'gomoku',
  '备忘录': 'memo',
  'memo': 'memo',
  '笔记': 'memo',
  '日记': 'memo',
  '聊天': 'chat',
  '微信': 'chat',
  'chat': 'chat',
  '设置': 'settings',
  'settings': 'settings',
  '配置': 'settings',
  '涂鸦': 'doodle',
  '画板': 'doodle',
  'doodle': 'doodle',
  '闹钟': 'alarm',
  'alarm': 'alarm',
  '时间': 'alarm',
  '扫雷': 'minesweeper',
  'minesweeper': 'minesweeper',
  '主题': 'theme',
  'theme': 'theme',
  '壁纸': 'theme',
  '个性化': 'theme',
  '朋友圈': 'forum',
  '广场': 'forum',
  'forum': 'forum',
  '世界书': 'worldbook',
  '设定': 'worldbook',
  'worldbook': 'worldbook',
};

export function ChatRoom({ chatId, onBack }: { chatId: string, onBack: () => void }) {
  const { chats, contacts, user, sendMessage, markChatRead, acceptTransfer, refundTransfer, collectRedPacket, updateChatName, transferMoney, sendRedPacket, updateContact, typingStatus, setTyping, blockContact, unblockContact, clearResponding, cleanBase64Messages, lastGameSession, aiTriggeredGame } = useChatStore();
  const { openApp, addAlarm, setGlobalAlert } = usePhoneStore();
  const { sharedImage, sharedRemark, setSharedImage } = usePhoneDataStore();
  const chat = chats.find(c => c.id === chatId);
  const [input, setInput] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const [paymentForm, setPaymentForm] = useState<{ show: boolean, type: 'redPacket' | 'transfer' | null }>({ show: false, type: null });
  const [editingName, setEditingName] = useState(false);
  const [showGroupSettings, setShowGroupSettings] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState('');
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [showAddMember, setShowAddMember] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const t = useTranslation().chat;
  
  // Handle open_app with mapping and error handling
  const handleOpenApp = (target: string) => {
    const appId = APP_MAP[target.toLowerCase()] || target;
    const validAppIds = ['settings', 'chat', 'memo', 'doodle', 'alarm', 'gomoku', 'minesweeper', 'flappy', 'theme', 'forum', 'worldbook'];
    
    if (validAppIds.includes(appId)) {
      openApp(appId, chatId);
    } else {
      // Show error alert instead of crashing
      setGlobalAlert({
        title: '系统提示',
        content: `应用 [${target}] 尚未安装或路径未配置`,
        avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=system',
      });
      
      // Notify AI that it failed
      sendMessage(chatId, {
        chatId,
        senderId: 'system',
        content: `[系统提示] 无法打开应用 "${target}"：未找到该应用。`,
        type: 'system'
      });
    }
  };

  // Debounce logic
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const pendingMessagesRef = useRef<string[]>([]);

  const isTyping = typingStatus[chatId] || false;

  // Timeout logic for isTyping
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    if (isTyping) {
      timeoutId = setTimeout(() => {
        clearResponding(chatId);
        cleanBase64Messages(chatId);
        
        // Add system message
        sendMessage(chatId, {
          chatId,
          senderId: 'system',
          content: '连接好像中断了，尝试重新发一条消息吧',
          type: 'system'
        });
      }, 15000); // 15 seconds timeout
    }
    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [isTyping, chatId, clearResponding, cleanBase64Messages, sendMessage]);

  // Intercept instructions
  useEffect(() => {
    if (!chat) return;
    const lastMessage = chat.messages[chat.messages.length - 1];
    if (lastMessage && lastMessage.senderId !== 'user' && lastMessage.instruction && !lastMessage.isRead) {
      const { instruction } = lastMessage;
      
      // Execute instruction
      setTimeout(() => {
        switch (instruction.action) {
          case 'set_alarm':
            if (instruction.time) {
              addAlarm({ time: instruction.time, label: 'AI 提醒', enabled: true });
            }
            break;
          case 'open_app':
            if (instruction.target) {
              const appId = APP_MAP[instruction.target.toLowerCase()] || instruction.target;
              if (['gomoku', 'minesweeper', 'flappy'].includes(appId)) {
                useChatStore.getState().setAiTriggeredGame(true);
              }
              handleOpenApp(instruction.target);
            }
            break;
        }
      }, 1000);
    }
  }, [chat?.messages.length]);

  const processedRedPacketsRef = useRef<Set<string>>(new Set());

  // Proactive game reporting trigger
  useEffect(() => {
    if (lastGameSession && aiTriggeredGame && !isTyping) {
      // Trigger AI proactively if the game was opened via AI
      triggerAiResponse(chatId, '', true);
    }
  }, [lastGameSession, aiTriggeredGame, chatId, isTyping]);

  useEffect(() => {
    markChatRead(chatId);
    messagesEndRef.current?.scrollIntoView({ block: 'nearest' });
    
    // AI grab red packet logic
    if (chat && chat.type === 'group') {
      const lastMessage = chat.messages[chat.messages.length - 1];
      if (lastMessage && lastMessage.type === 'redpacket') {
        if (processedRedPacketsRef.current.has(lastMessage.id)) return;
        processedRedPacketsRef.current.add(lastMessage.id);
        
        const metadata = lastMessage.metadata;
        if (metadata) {
          const collectedBy = metadata.collectedBy || [];
          const totalCount = metadata.count;
          
          if (collectedBy.length < totalCount) {
            const aiParticipants = chat.participantIds.filter(id => id !== 'user');
            const ungrabbedAIs = aiParticipants.filter(id => !collectedBy.find((c: any) => c.userId === id));
            
            ungrabbedAIs.forEach(aiId => {
              const delay = Math.floor(Math.random() * 3000) + 2000; // 2-5 seconds
              setTimeout(() => {
                const currentChat = useChatStore.getState().chats.find(c => c.id === chatId);
                const currentMsg = currentChat?.messages.find(m => m.id === lastMessage.id);
                if (currentMsg && currentMsg.metadata.collectedBy.length < currentMsg.metadata.count) {
                  useChatStore.getState().collectRedPacket(lastMessage.id, chatId, aiId);
                  
                  setTimeout(() => {
                    const updatedChat = useChatStore.getState().chats.find(c => c.id === chatId);
                    const updatedMsg = updatedChat?.messages.find(m => m.id === lastMessage.id);
                    const myGrab = updatedMsg?.metadata.collectedBy.find((c: any) => c.userId === aiId);
                    if (myGrab) {
                      const amount = myGrab.amount;
                      const aiName = useChatStore.getState().contacts.find(c => c.id === aiId)?.name || 'AI';
                      const prompt = `[系统通知] 你刚刚抢到了一个红包，金额为 ${amount} 元。请根据你的性格和这个金额（如果是0.01就是运气极差，如果是大额就是运气爆棚）在群里发一条简短的吐槽或感谢。`;
                      triggerAiResponse(chatId, prompt, false, aiId);
                    }
                  }, 1000);
                }
              }, delay);
            });
          }
        }
      }
    }
  }, [chat?.messages.length]);

  if (!chat) return null;

  const handleSend = async () => {
    if (!input.trim() && !sharedImage) return;
    const msg = input.trim();
    setInput('');
    
    if (sharedImage) {
      const finalRemark = (sharedRemark || '') + (msg ? (sharedRemark ? '\n' : '') + msg : '');
      sendMessage(chatId, { chatId, senderId: 'user', content: sharedImage, type: 'image' as any });
      if (finalRemark) {
        sendMessage(chatId, { chatId, senderId: 'user', content: finalRemark, type: 'text' });
      }
      setSharedImage(null);
      
      // Use a special prefix to let AI know it's from the doodle app
      const aiPrompt = `[来自涂鸦应用] ${finalRemark}`;
      const imageToShare = sharedImage;
      setSharedImage(null);
      await triggerAiResponse(chatId, aiPrompt, false, undefined, undefined, imageToShare);
    } else {
      sendMessage(chatId, { chatId, senderId: 'user', content: msg, type: 'text' });
      
      // Debounce logic: wait 2.5 seconds before triggering AI
      pendingMessagesRef.current.push(msg);
      
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      
      debounceTimerRef.current = setTimeout(async () => {
        const combinedMsg = pendingMessagesRef.current.join('\n');
        pendingMessagesRef.current = [];
        debounceTimerRef.current = null;
        
        cleanBase64Messages(chatId);
        await triggerAiResponse(chatId, combinedMsg);
      }, 2500);
    }
  };

  const handleTransfer = () => {
    inputRef.current?.blur();
    setPaymentForm({ show: true, type: 'transfer' });
    setShowMenu(false);
  };

  const handleRedPacket = () => {
    inputRef.current?.blur();
    setPaymentForm({ show: true, type: 'redPacket' });
    setShowMenu(false);
  };

  const contact = chat.type === 'single' ? contacts.find(c => c.id === chat.participantIds[0]) : null;
  let title: React.ReactNode = chat.name;
  if (chat.type === 'single') {
    title = (
      <div className="flex items-center gap-1">
        <span className="truncate max-w-[150px]">{contact?.name || 'Unknown'}</span>
        {contact?.isSpecialCare && <span className="text-pink-400 text-sm shrink-0">❤️</span>}
      </div>
    );
  } else {
    title = `${title || t.createGroup}(${chat.participantIds.length + 1})`;
  }

  const displayTitle = isTyping ? (
    <div className="flex items-center gap-1">
      {title}
      <span className="text-xs text-gray-400 font-normal shrink-0">(正在输入...)</span>
    </div>
  ) : title;

  return (
    <div className="h-full w-full bg-transparent flex flex-col relative z-10">
      <AppHeader title={displayTitle} onBack={onBack}>
        {chat.type === 'single' && (
          <button 
            onClick={() => contact?.isBlocked ? unblockContact(contact.id) : blockContact(contact.id)}
            className={`p-2 transition-colors ${contact?.isBlocked ? 'text-red-500' : 'text-gray-600'}`}
            title={contact?.isBlocked ? '解除拉黑' : '拉黑该角色'}
          >
            {contact?.isBlocked ? <ShieldOff size={20} /> : <Shield size={20} />}
          </button>
        )}
        {chat.type === 'group' && (
          <button 
            onClick={() => { 
              setNewName(chat.name || ''); 
              setNewAvatar(chat.avatar || '');
              setShowGroupSettings(true); 
            }}
            className="p-2 text-gray-600"
          >
            <Users size={20} />
          </button>
        )}
      </AppHeader>

      {showGroupSettings && chat.type === 'group' && (
        <div className="absolute inset-0 z-50 bg-white/95 backdrop-blur-xl flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-300">
          <AppHeader title="群聊设置" onBack={() => setShowGroupSettings(false)} />
          
          <div className="flex-1 overflow-y-auto p-6 space-y-8">
            {/* Group Info */}
            <section className="space-y-4">
              <div className="flex flex-col items-center gap-4">
                <div className="relative group cursor-pointer" onClick={() => avatarInputRef.current?.click()}>
                  <img 
                    src={newAvatar || chat.avatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${chat.id}`} 
                    className="w-24 h-24 rounded-3xl object-cover shadow-xl border-4 border-white"
                    alt="Group Avatar"
                  />
                  <div className="absolute inset-0 bg-black/40 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                    <span className="text-white text-xs font-bold">修改</span>
                  </div>
                </div>
                <input 
                  type="file" 
                  ref={avatarInputRef} 
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => setNewAvatar(reader.result as string);
                      reader.readAsDataURL(file);
                    }
                  }} 
                  accept="image/*" 
                  className="hidden" 
                />
                <div className="w-full space-y-2">
                  <label className="text-[10px] text-gray-400 uppercase font-bold tracking-widest ml-1">群聊头像 URL</label>
                  <div className="flex gap-2">
                    <input 
                      value={newAvatar}
                      onChange={e => setNewAvatar(e.target.value)}
                      className="flex-1 px-4 py-2 bg-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      placeholder="输入头像图片链接..."
                    />
                    <button 
                      onClick={() => {
                        useChatStore.getState().updateChat(chatId, { avatar: newAvatar });
                        setGlobalAlert({ title: '成功', content: '群头像已更新', avatar: newAvatar });
                      }}
                      className="px-4 py-2 bg-blue-500 text-white rounded-xl text-sm font-bold active:scale-95 transition-transform"
                    >
                      更新
                    </button>
                  </div>
                </div>
                <div className="w-full space-y-2">
                  <label className="text-[10px] text-gray-400 uppercase font-bold tracking-widest ml-1">群聊名称</label>
                  <div className="flex gap-2">
                    <input 
                      value={newName}
                      onChange={e => setNewName(e.target.value)}
                      className="flex-1 px-4 py-2 bg-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      placeholder="输入群聊名称..."
                    />
                    <button 
                      onClick={() => {
                        useChatStore.getState().updateChatName(chatId, newName);
                        setGlobalAlert({ title: '成功', content: '群名称已更新', avatar: chat.avatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${chat.id}` });
                      }}
                      className="px-4 py-2 bg-blue-500 text-white rounded-xl text-sm font-bold active:scale-95 transition-transform"
                    >
                      更新
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Members */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-800">群成员 ({chat.participantIds.length + 1})</h3>
                <button 
                  onClick={() => setShowAddMember(true)}
                  className="flex items-center gap-1 text-blue-500 text-xs font-bold"
                >
                  <Plus size={14} />
                  <span>邀请新成员</span>
                </button>
              </div>

              <div className="grid grid-cols-4 gap-4">
                {/* User */}
                <div className="flex flex-col items-center gap-1">
                  <img src={user.avatar} className="w-12 h-12 rounded-xl object-cover shadow-sm" alt="Me" />
                  <span className="text-[10px] text-gray-500 truncate w-full text-center">我</span>
                </div>
                {/* AI Participants */}
                {chat.participantIds.map(pid => {
                  const p = contacts.find(c => c.id === pid);
                  if (!p) return null;
                  return (
                    <div key={pid} className="flex flex-col items-center gap-1 relative group">
                      <img src={p.avatar} className="w-12 h-12 rounded-xl object-cover shadow-sm" alt={p.name} />
                      <span className="text-[10px] text-gray-500 truncate w-full text-center">{p.name}</span>
                      <button 
                        onClick={() => {
                          useChatStore.getState().removeParticipant(chatId, pid);
                          setGlobalAlert({ title: '移出群聊', content: `已将 ${p.name} 移出群聊`, avatar: p.avatar });
                        }}
                        className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {showAddMember && (
        <div className="absolute inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-end animate-in fade-in duration-300">
          <div className="w-full bg-white rounded-t-[32px] p-6 space-y-6 animate-in slide-in-from-bottom-full duration-300">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">邀请新成员</h3>
              <button onClick={() => setShowAddMember(false)} className="p-2 bg-gray-100 rounded-full">
                <X size={20} />
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto space-y-2 no-scrollbar">
              {contacts.filter(c => !chat.participantIds.includes(c.id)).map(c => (
                <button 
                  key={c.id}
                  onClick={() => {
                    useChatStore.getState().addParticipants(chatId, [c.id]);
                    setShowAddMember(false);
                    setGlobalAlert({ title: '邀请成功', content: `已邀请 ${c.name} 加入群聊`, avatar: c.avatar });
                  }}
                  className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-2xl transition-colors active:scale-[0.98]"
                >
                  <img src={c.avatar} className="w-12 h-12 rounded-xl object-cover" alt={c.name} />
                  <div className="flex-1 text-left">
                    <div className="font-bold text-gray-800">{c.name}</div>
                    <div className="text-xs text-gray-400 line-clamp-1">{c.persona}</div>
                  </div>
                  <Plus size={20} className="text-blue-500" />
                </button>
              ))}
              {contacts.filter(c => !chat.participantIds.includes(c.id)).length === 0 && (
                <div className="text-center py-8 text-gray-400 text-sm">所有联系人已在群聊中</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar overscroll-contain scroll-touch">
        {contact?.isBlocked && (
          <div className="text-center text-[11px] text-red-400/60 my-2 font-light tracking-wider italic">你已拉黑该人</div>
        )}
        {chat.messages.map(msg => {
          if (msg.type === 'system') {
            const isError = msg.metadata?.error;
            return <div key={msg.id} className={`text-center text-[11px] my-4 font-light tracking-wider italic ${isError ? 'text-red-500 font-medium' : 'text-black/30'}`}>{msg.content}</div>;
          }

          const isMe = msg.senderId === 'user';
          const sender = isMe ? user : contacts.find(c => c.id === msg.senderId);
          if (!sender) return null;

          return (
            <div key={msg.id} className={`flex items-start gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
              <img src={sender.avatar} className="w-10 h-10 rounded-md object-cover shrink-0" alt={sender.name} />
              <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[70%] relative`}>
                {chat.type === 'group' && !isMe && <span className="text-xs text-gray-500 mb-1 ml-1">{sender.name}</span>}
                
                <div className="flex items-center gap-1">
                  {isMe && msg.metadata?.failed && (
                    <AlertCircle size={16} className="text-red-500 shrink-0" />
                  )}
                  {(msg.type === 'text' || msg.type === 'image' || msg.type === 'card') && (
                    <div className={`px-3 py-2 text-[15px] rounded-lg shadow-sm break-words ${isMe ? 'bg-[#95ec69] text-black' : 'bg-white/80 backdrop-blur-sm text-black'}`}>
                      {msg.type === 'image' ? (
                        <img src={msg.content} alt="Shared" className="max-w-[200px] rounded-md" />
                      ) : msg.type === 'card' ? (
                        <div className="flex flex-col gap-2 min-w-[180px]">
                          <div className="flex items-center gap-2 text-pink-500 font-bold">
                            <Gamepad2 size={20} />
                            <span>五子棋对战邀请</span>
                          </div>
                          <p className="text-sm text-gray-600">{msg.content}</p>
                          <button 
                            onClick={() => openApp('gomoku', chatId)}
                            className="mt-2 w-full py-2 bg-pink-500 text-white rounded-xl text-sm font-bold active:scale-95 transition-transform shadow-sm"
                          >
                            接受挑战
                          </button>
                        </div>
                      ) : (
                        (() => {
                          const content = msg.content;
                          if (typeof content !== 'string') return '[解析异常]';
                          
                          // Instruction Filter / JSON Guard
                          const isJsonLike = (str: string) => {
                            const trimmed = str.trim();
                            return (trimmed.startsWith('{') && trimmed.endsWith('}')) || 
                                   (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
                                   trimmed.includes('"senderId":') || 
                                   trimmed.includes('"content":') ||
                                   trimmed.includes('"instruction":');
                          };

                          if (isJsonLike(content)) {
                            return <span className="text-red-400 italic text-xs">系统解析异常，请稍后再试</span>;
                          }

                          return content;
                        })()
                      )}
                    </div>
                  )}
                </div>

                {msg.type === 'transfer' && (
                  <TransferCard message={msg} chatId={chatId} />
                )}

                {msg.type === 'redpacket' && (
                  <RedPacketCard message={msg} chatId={chatId} />
                )}

                {isMe && (
                  <span className="text-[10px] text-gray-400 mt-1 mr-1">
                    {msg.isRead ? t.read : t.unread}
                  </span>
                )}
                {!isMe && msg.type === 'text' && (
                  <span className={`text-[10px] mt-1 ml-1 ${msg.isRead ? 'text-gray-400' : 'text-[#07c160]'}`}>
                    {msg.isRead ? t.read : t.unread}
                  </span>
                )}
              </div>
            </div>
          );
        })}
        {isTyping && (
          <div className="flex items-start gap-2">
            <img 
              src={contacts.find(c => c.id === chat.participantIds[0])?.avatar || ''} 
              className="w-10 h-10 rounded-md object-cover shrink-0" 
              alt="Typing" 
            />
            <div className="bg-white/80 backdrop-blur-sm px-3 py-2 rounded-lg shadow-sm flex items-center gap-1">
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="bg-white/40 backdrop-blur-sm border-t border-white/10 shrink-0 pb-safe">
        {sharedImage && (
          <div className="p-3 bg-white/60 backdrop-blur-md border-b border-white/20">
            <div className="flex gap-3">
              <div className="relative w-24 h-24 shrink-0">
                <img src={sharedImage} alt="Shared" className="w-full h-full object-cover rounded-xl shadow-md border-2 border-white" />
                <button 
                  onClick={() => setSharedImage(null)}
                  className="absolute -top-2 -right-2 bg-red-500 rounded-full text-white p-1 shadow-lg active:scale-90 transition-transform"
                >
                  <X size={14} />
                </button>
              </div>
              {sharedRemark && (
                <div className="flex-1 flex flex-col justify-center">
                  <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider mb-1">涂鸦备注</span>
                  <p className="text-sm text-gray-700 line-clamp-3 italic">"{sharedRemark}"</p>
                </div>
              )}
            </div>
          </div>
        )}
        <div className="flex items-end p-2 gap-2">
          <div className="flex-1 bg-white/50 backdrop-blur-sm rounded-xl min-h-[40px] flex items-center px-2 border border-white/20">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              className="w-full bg-transparent border-none focus:outline-none text-[15px] py-2 text-gray-800"
            />
          </div>
          {(input.trim() || sharedImage) ? (
            <button onClick={handleSend} className="w-10 h-10 bg-[#07c160] rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm active:scale-95 transition-transform">
              <Send size={20} />
            </button>
          ) : (
            <button onClick={() => setShowMenu(!showMenu)} className="w-10 h-10 rounded-full border border-gray-400 flex items-center justify-center text-gray-600 shrink-0 hover:bg-white/20 transition-colors">
              <Plus size={24} />
            </button>
          )}
        </div>
        
        {showMenu && (
          <div className="h-32 bg-transparent border-t border-white/10 flex items-center p-4 gap-6 overflow-x-auto no-scrollbar">
            {chat.type === 'single' && (
              <button 
                onClick={() => {
                  const contactId = chat.participantIds[0];
                  const contact = contacts.find(c => c.id === contactId);
                  if (contact) {
                    updateContact(contactId, { isSpecialCare: !contact.isSpecialCare });
                  }
                }}
                className="flex flex-col items-center gap-2 active:scale-95 transition-transform"
              >
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border border-white/20 shadow-sm transition-colors ${contacts.find(c => c.id === chat.participantIds[0])?.isSpecialCare ? 'bg-pink-400 text-white' : 'bg-white/60 text-gray-400'}`}>
                  <Star size={24} />
                </div>
                <span className="text-xs text-gray-600 font-medium">特别关心</span>
              </button>
            )}
            {chat.type === 'single' && (
              <button onClick={handleTransfer} className="flex flex-col items-center gap-2 active:scale-95 transition-transform">
                <div className="w-14 h-14 bg-white/60 backdrop-blur-sm rounded-2xl flex items-center justify-center text-orange-500 border border-white/20 shadow-sm">
                  <span className="text-2xl font-bold">¥</span>
                </div>
                <span className="text-xs text-gray-600 font-medium">{t.transfer}</span>
              </button>
            )}
            {chat.type === 'group' && (
              <button onClick={handleRedPacket} className="flex flex-col items-center gap-2 active:scale-95 transition-transform">
                <div className="w-14 h-14 bg-white/60 backdrop-blur-sm rounded-2xl flex items-center justify-center text-red-500 border border-white/20 shadow-sm">
                  <span className="text-2xl font-bold">🧧</span>
                </div>
                <span className="text-xs text-gray-600 font-medium">{t.redPacket}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {paymentForm.show && (
        <PaymentForm 
          type={paymentForm.type!} 
          chatId={chatId} 
          onClose={() => setPaymentForm({ show: false, type: null })} 
          onPaymentSent={(amount, message) => {
            const typeText = paymentForm.type === 'redPacket' ? '红包' : '转账';
            triggerAiResponse(chatId, `[系统消息] 玩家给你发了一个${typeText}，金额：${amount}元，留言：${message}。请根据你的性格和亲密度决定是否领取并回复。`);
          }}
        />
      )}
    </div>
  );
}
