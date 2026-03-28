import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { globalEventBus, EVENTS } from '../utils/eventBus';
import { indexedDBStorage } from '../utils/storage';

export interface UserProfile {
  id: string;
  name: string;
  avatar: string;
  walletBalance: number;
  momentsBg: string;
}

export interface Contact {
  id: string;
  name: string;
  avatar: string;
  persona: string;
  personaPrompt: string; // Added
  postFrequency: number; // Added
  vaultBalance: number;
  intimacy: number;
  isSpecialCare?: boolean;
  lastProactiveTime?: number;
  isBlocked?: boolean; // User blocks AI
  blockedByUser?: boolean; // AI blocks user
  blockExpiresAt?: number; // When AI unblocks user
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  timestamp: number;
  type: 'text' | 'transfer' | 'redpacket' | 'system' | 'image' | 'card';
  isRead: boolean;
  metadata?: any;
  instruction?: {
    action: string;
    [key: string]: any;
  };
}

export interface Chat {
  id: string;
  type: 'single' | 'group';
  name?: string;
  avatar?: string;
  participantIds: string[];
  messages: Message[];
  hasWarnedLimit?: boolean;
  hasWarnedScreenTime?: boolean; // Added to prevent repeated warnings
  unrepliedCount: number;
  lastUserMessageTime: number;
  isHijacked?: boolean;
  hijackedBy?: string;
}

export interface Moment {
  id: string;
  authorId: string;
  content: string;
  image?: string;
  timestamp: number;
  likes: string[];
  comments: { id: string; authorId: string; content: string }[];
}

export interface Transaction {
  id: string;
  contactId: string;
  amount: number;
  totalAmount?: number;
  splitList?: { userId: string; amount: number }[];
  type: 'send' | 'receive' | 'redPacket';
  status: 'pending' | 'accepted' | 'rejected';
  message: string;
  timestamp: number;
}

export interface GameSession {
  gameId: 'flappy' | 'minesweeper' | 'gomoku';
  timestamp: number;
  stats: any;
}

interface ChatState {
  user: UserProfile;
  contacts: Contact[];
  chats: Chat[];
  moments: Moment[];
  transactions: Transaction[];
  contactIntimacy: Record<string, number>;
  isResponding: Record<string, boolean>;
  respondingSince: Record<string, number>;
  lastGameSession: GameSession | null;

  updateBalance: (delta: number) => void;
  recordTransaction: (tx: Transaction) => void;
  updateTransactionStatus: (txId: string, status: Transaction['status']) => void;
  updateIntimacy: (contactId: string, delta: number) => void;
  setResponding: (chatId: string, status: boolean, timestamp?: number) => void;
  clearResponding: (chatId: string) => void;
  cleanBase64Messages: (chatId: string) => void;
  setGameSession: (session: GameSession | null) => void;
  aiTriggeredGame: boolean;
  lastGameReportTime: number;
  setAiTriggeredGame: (val: boolean) => void;
  setLastGameReportTime: (time: number) => void;

  updateUser: (data: Partial<UserProfile>) => void;
  addContact: (contact: Omit<Contact, 'id' | 'vaultBalance' | 'intimacy' | 'personaPrompt' | 'postFrequency'>) => void;
  updateContact: (id: string, data: Partial<Contact>) => void;
  deleteContact: (id: string) => void;
  blockContact: (id: string) => void;
  unblockContact: (id: string) => void;
  aiBlockUser: (id: string, durationMinutes: number) => void;
  aiUnblockUser: (id: string) => void;
  setContacts: (contacts: Contact[]) => void;
  
  createChat: (participantIds: string[], type: 'single' | 'group', name?: string) => string;
  deleteChat: (id: string) => void;
  updateChat: (id: string, data: Partial<Chat>) => void;
  updateChatName: (id: string, name: string) => void;
  addParticipants: (chatId: string, participantIds: string[]) => void;
  removeParticipant: (chatId: string, participantId: string) => void;
  
  sendMessage: (chatId: string, message: Omit<Message, 'id' | 'timestamp' | 'isRead'>) => void;
  markChatRead: (chatId: string) => void;
  
  addMoment: (authorId: string, content: string, image?: string, timestamp?: number) => void;
  likeMoment: (momentId: string, userId: string) => void;
  commentMoment: (momentId: string, authorId: string, content: string) => void;
  
  transferMoney: (fromId: string, toId: string, amount: number, chatId: string, memo?: string) => void;
  acceptTransfer: (messageId: string, chatId: string) => void;
  refundTransfer: (messageId: string, chatId: string) => void;
  updateMessageStatus: (chatId: string, messageId: string, status: string) => void;
  sendRedPacket: (chatId: string, senderId: string, totalAmount: number, count: number, message?: string) => void;
  collectRedPacket: (messageId: string, chatId: string, userId: string) => void;
  
  activeChatId: string | null;
  setActiveChatId: (id: string | null) => void;
  typingStatus: Record<string, boolean>; // chatId -> isTyping
  setTyping: (chatId: string, isTyping: boolean) => void;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      user: {
        id: 'user',
        name: '我',
        avatar: 'https://api.dicebear.com/7.x/notionists/svg?seed=user',
        walletBalance: 5200,
        momentsBg: 'https://picsum.photos/seed/moments/800/600'
      },
      transactions: [],
      contactIntimacy: {},
      isResponding: {},
      respondingSince: {},
      
      updateBalance: (delta) => set((state) => ({ user: { ...state.user, walletBalance: state.user.walletBalance + delta } })),
      recordTransaction: (tx) => set((state) => ({ transactions: [...state.transactions, tx] })),
      updateTransactionStatus: (txId, status) => set((state) => ({
        transactions: state.transactions.map(t => t.id === txId ? { ...t, status } : t)
      })),
      updateIntimacy: (contactId, delta) => set((state) => ({
        contactIntimacy: { ...state.contactIntimacy, [contactId]: (state.contactIntimacy[contactId] || 0) + delta }
      })),
      setResponding: (chatId, status, timestamp = Date.now()) => set((state) => ({
        isResponding: { ...state.isResponding, [chatId]: status },
        respondingSince: { ...state.respondingSince, [chatId]: status ? timestamp : 0 }
      })),
      clearResponding: (chatId) => set((state) => ({
        isResponding: { ...state.isResponding, [chatId]: false },
        respondingSince: { ...state.respondingSince, [chatId]: 0 },
        typingStatus: { ...state.typingStatus, [chatId]: false }
      })),
      cleanBase64Messages: (chatId) => set((state) => {
        const chat = state.chats.find(c => c.id === chatId);
        if (!chat) return state;
        
        const updatedMessages = chat.messages.map(m => {
          if (m.type === 'text' && m.content.includes('data:image/')) {
            // Remove or truncate base64 string
            const cleanedContent = m.content.replace(/data:image\/[a-zA-Z0-9+;/=]+/g, '[图片数据已清除]');
            return { ...m, content: cleanedContent };
          }
          return m;
        });
        
        return {
          chats: state.chats.map(c => c.id === chatId ? { ...c, messages: updatedMessages } : c)
        };
      }),
      
      contacts: [
        {
          id: 'ai_assistant',
          name: 'AI 助手',
          avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=assistant',
          persona: '一个乐于助人的AI助手，说话简洁明了。',
          personaPrompt: '一个乐于助人的AI助手，说话简洁明了。',
          postFrequency: 1,
          vaultBalance: 0,
          intimacy: 0,
          isSpecialCare: true
        }
      ],
      chats: [],
      moments: [],
      
      updateUser: (data) => set((state) => ({ user: { ...state.user, ...data } })),
      addContact: (contact) => set((state) => ({ 
        contacts: [...state.contacts, { ...contact, id: `contact_${Date.now()}`, vaultBalance: 0, intimacy: 0, personaPrompt: contact.persona, postFrequency: 1 }] 
      })),
      updateContact: (id, data) => {
        set((state) => {
          let newContacts = state.contacts.map(c => c.id === id ? { ...c, ...data } : c);
          
          // Enforce single special care
          if (data.isSpecialCare) {
            newContacts = newContacts.map(c => c.id === id ? c : { ...c, isSpecialCare: false });
          }
          
          return { contacts: newContacts };
        });
        globalEventBus.publish(EVENTS.CONTACT_UPDATED, { contactId: id });
      },
      deleteContact: (id) => set((state) => ({
        contacts: state.contacts.filter(c => c.id !== id),
        chats: state.chats.filter(c => !(c.type === 'single' && c.participantIds.includes(id)))
      })),
      blockContact: (id) => set((state) => ({
        contacts: state.contacts.map(c => c.id === id ? { ...c, isBlocked: true } : c)
      })),
      unblockContact: (id) => set((state) => ({
        contacts: state.contacts.map(c => c.id === id ? { ...c, isBlocked: false } : c)
      })),
      aiBlockUser: (id, durationMinutes) => set((state) => ({
        contacts: state.contacts.map(c => c.id === id ? { 
          ...c, 
          blockedByUser: true, 
          blockExpiresAt: Date.now() + durationMinutes * 60 * 1000 
        } : c)
      })),
      aiUnblockUser: (id) => set((state) => ({
        contacts: state.contacts.map(c => c.id === id ? { ...c, blockedByUser: false, blockExpiresAt: undefined } : c)
      })),
      setContacts: (contacts) => set({ contacts }),
      
      createChat: (participantIds, type, name) => {
        const id = `chat_${Date.now()}`;
        set((state) => ({
          chats: [...state.chats, { 
            id, 
            type, 
            name, 
            participantIds, 
            messages: [],
            unrepliedCount: 0,
            lastUserMessageTime: Date.now()
          }]
        }));
        return id;
      },
      deleteChat: (id) => set((state) => ({
        chats: state.chats.filter(c => c.id !== id)
      })),
      updateChat: (id, data) => set((state) => ({
        chats: state.chats.map(c => c.id === id ? { ...c, ...data } : c)
      })),
      updateChatName: (id, name) => set((state) => ({
        chats: state.chats.map(c => c.id === id ? { ...c, name } : c)
      })),
      addParticipants: (chatId, participantIds) => set((state) => ({
        chats: state.chats.map(c => c.id === chatId ? { ...c, participantIds: [...new Set([...c.participantIds, ...participantIds])] } : c)
      })),
      removeParticipant: (chatId, participantId) => set((state) => ({
        chats: state.chats.map(c => c.id === chatId ? { ...c, participantIds: c.participantIds.filter(id => id !== participantId) } : c)
      })),
      
      sendMessage: (chatId, message) => set((state) => {
        const chat = state.chats.find(c => c.id === chatId);
        if (!chat) return state;
        
        const isUser = message.senderId === 'user';
        const contact = chat.type === 'single' ? state.contacts.find(c => c.id === chat.participantIds[0]) : null;
        
        // Check if blocked by AI
        const isBlockedByAi = isUser && contact?.blockedByUser && (contact.blockExpiresAt || 0) > Date.now();
        
        // Check if AI is blocked by user
        const isAiBlocked = !isUser && contact?.isBlocked;
        
        if (isAiBlocked) return state; // AI cannot send messages if blocked

        const newMsg: Message = { 
          ...message, 
          id: `msg_${Date.now()}_${Math.random()}`, 
          timestamp: Date.now(), 
          isRead: isUser,
          metadata: { ...message.metadata, failed: isBlockedByAi }
        };
        
        let updatedMessages = [...chat.messages, newMsg];
        let hasWarned = chat.hasWarnedLimit;
        
        if (updatedMessages.length >= 90 && !hasWarned) {
          hasWarned = true;
          updatedMessages.push({
            id: `sys_${Date.now()}`,
            chatId,
            senderId: 'system',
            content: '聊天记录即将达到100条上限，旧消息将自动归档。',
            timestamp: Date.now(),
            type: 'system',
            isRead: true
          });
        }
        
        if (updatedMessages.length > 100) {
          updatedMessages = updatedMessages.slice(updatedMessages.length - 100);
        }
        
        return {
          chats: state.chats.map(c => c.id === chatId ? { 
            ...c, 
            messages: updatedMessages, 
            hasWarnedLimit: hasWarned,
            unrepliedCount: isUser ? 0 : (message.metadata?.isProactive ? c.unrepliedCount + 1 : c.unrepliedCount),
            lastUserMessageTime: isUser ? Date.now() : c.lastUserMessageTime
          } : c)
        };
      }),
      
      markChatRead: (chatId) => set((state) => ({
        chats: state.chats.map(c => c.id === chatId ? {
          ...c,
          messages: c.messages.map(m => m.senderId !== 'user' ? { ...m, isRead: true } : m)
        } : c)
      })),
      
      addMoment: (authorId, content, image, timestamp) => set((state) => {
        // Deduplication: check if content is same as most recent moment
        if (state.moments.length > 0 && state.moments[0].content === content && state.moments[0].authorId === authorId) {
          return state;
        }
        
        const newMoment: Moment = { 
          id: `moment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`, 
          authorId, 
          content, 
          image, 
          timestamp: timestamp || Date.now(), 
          likes: [], 
          comments: [] 
        };
        
        return {
          moments: [newMoment, ...state.moments]
        };
      }),
      likeMoment: (momentId, userId) => set((state) => ({
        moments: state.moments.map(m => m.id === momentId ? {
          ...m,
          likes: m.likes.includes(userId) ? m.likes.filter(id => id !== userId) : [...m.likes, userId]
        } : m)
      })),
      commentMoment: (momentId, authorId, content) => set((state) => ({
        moments: state.moments.map(m => m.id === momentId ? {
          ...m,
          comments: [...m.comments, { id: `comment_${Date.now()}`, authorId, content }]
        } : m)
      })),
      
      transferMoney: (fromId, toId, amount, chatId, memo) => set((state) => {
        let user = { ...state.user };
        let contacts = [...state.contacts];
        
        if (fromId === 'user') {
          user.walletBalance -= amount;
        } else {
          contacts = contacts.map(c => c.id === fromId ? { ...c, vaultBalance: c.vaultBalance - amount } : c);
        }
        
        const msg: Omit<Message, 'id' | 'timestamp' | 'isRead'> = {
          chatId,
          senderId: fromId,
          content: `转账 ¥${amount}`,
          type: 'transfer',
          metadata: { amount, toId, accepted: false, refunded: false, memo }
        };
        
        get().sendMessage(chatId, msg);
        
        return { user, contacts };
      }),
      
      acceptTransfer: (messageId, chatId) => {
        console.log('Transfer Received Status Updated');
        return set((state) => {
          const chat = state.chats.find(c => c.id === chatId);
          if (!chat) return state;
          
          const msg = chat.messages.find(m => m.id === messageId);
          if (!msg || msg.type !== 'transfer' || msg.metadata?.accepted || msg.metadata?.refunded) return state;
          
          const amount = msg.metadata.amount;
          const toId = msg.metadata.toId;
          
          let user = { ...state.user };
          let contacts = [...state.contacts];
          
          if (toId === 'user') {
            user.walletBalance += amount;
          } else {
            contacts = contacts.map(c => c.id === toId ? { ...c, vaultBalance: c.vaultBalance + amount } : c);
          }
          
          const updatedChats = state.chats.map(c => c.id === chatId ? {
            ...c,
            messages: c.messages.map(m => m.id === messageId ? { 
              ...m, 
              metadata: { ...m.metadata, accepted: true, status: 'received' } 
            } : m)
          } : c);
          
          return { user, contacts, chats: updatedChats };
        });
      },

      updateMessageStatus: (chatId, messageId, status) => set((state) => ({
        chats: state.chats.map(c => c.id === chatId ? {
          ...c,
          messages: c.messages.map(m => m.id === messageId ? {
            ...m,
            metadata: { ...m.metadata, status }
          } : m)
        } : c)
      })),

      refundTransfer: (messageId, chatId) => set((state) => {
        const chat = state.chats.find(c => c.id === chatId);
        if (!chat) return state;
        
        const msg = chat.messages.find(m => m.id === messageId);
        if (!msg || msg.type !== 'transfer' || msg.metadata?.accepted || msg.metadata?.refunded) return state;
        
        const amount = msg.metadata.amount;
        const fromId = msg.senderId;
        
        let user = { ...state.user };
        let contacts = [...state.contacts];
        
        if (fromId === 'user') {
          user.walletBalance += amount;
        } else {
          contacts = contacts.map(c => c.id === fromId ? { ...c, vaultBalance: c.vaultBalance + amount } : c);
        }
        
        const updatedChats = state.chats.map(c => c.id === chatId ? {
          ...c,
          messages: c.messages.map(m => m.id === messageId ? { ...m, metadata: { ...m.metadata, refunded: true } } : m)
        } : c);
        
        return { user, contacts, chats: updatedChats };
      }),
      
      sendRedPacket: (chatId, senderId, totalAmount, count, message) => set((state) => {
        let user = { ...state.user };
        if (senderId === 'user') {
          user.walletBalance -= totalAmount;
        }
        
        // 拼手气算法
        let remaining = totalAmount;
        const distribution = Array.from({ length: count }).map((_, i) => {
          if (i === count - 1) return Number(remaining.toFixed(2));
          // 确保每个人至少有 0.01
          const max = remaining - (count - 1 - i) * 0.01;
          const amount = Number((Math.random() * (max / 2) + 0.01).toFixed(2));
          remaining = Number((remaining - amount).toFixed(2));
          return amount;
        });
        
        const msg: Omit<Message, 'id' | 'timestamp' | 'isRead'> = {
          chatId,
          senderId,
          content: message || '恭喜发财，大吉大利',
          type: 'redpacket',
          metadata: { totalAmount, count, distribution, collectedBy: [], message }
        };
        
        get().sendMessage(chatId, msg);
        return { user };
      }),
      
      collectRedPacket: (messageId, chatId, userId) => set((state) => {
        const chat = state.chats.find(c => c.id === chatId);
        if (!chat) return state;
        
        const msg = chat.messages.find(m => m.id === messageId);
        if (!msg || msg.type !== 'redpacket') return state;
        
        const collectedBy = msg.metadata.collectedBy || [];
        if (collectedBy.find((c: any) => c.userId === userId)) return state;
        if (collectedBy.length >= msg.metadata.count) return state;
        
        const amount = msg.metadata.distribution[collectedBy.length];
        const newCollectedBy = [...collectedBy, { userId, amount }];
        
        let user = { ...state.user };
        let contacts = [...state.contacts];
        
        if (userId === 'user') {
          user.walletBalance += amount;
        } else {
          contacts = contacts.map(c => c.id === userId ? { ...c, vaultBalance: c.vaultBalance + amount } : c);
        }
        
        const updatedChats = state.chats.map(c => c.id === chatId ? {
          ...c,
          messages: c.messages.map(m => m.id === messageId ? { ...m, metadata: { ...m.metadata, collectedBy: newCollectedBy } } : m)
        } : c);
        
        return { user, contacts, chats: updatedChats };
      }),
      
      activeChatId: null,
      setActiveChatId: (activeChatId) => set({ activeChatId }),
      typingStatus: {},
      setTyping: (chatId, isTyping) => set((state) => ({
        typingStatus: { ...state.typingStatus, [chatId]: isTyping }
      })),
      lastGameSession: null,
      aiTriggeredGame: false,
      lastGameReportTime: 0,
      setAiTriggeredGame: (val) => set({ aiTriggeredGame: val }),
      setLastGameReportTime: (time) => set({ lastGameReportTime: time }),
      setGameSession: (session) => set({ lastGameSession: session }),
    }),
    {
      name: 'chat-os-storage',
      storage: createJSONStorage(() => indexedDBStorage),
      partialize: (state) => Object.fromEntries(
        Object.entries(state).filter(([key]) => !['isResponding', 'typingStatus', 'respondingSince', 'aiTriggeredGame'].includes(key))
      ),
    }
  )
);
