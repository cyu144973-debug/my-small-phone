import { useChatStore } from '../../store/useChatStore';
import { formatDistanceToNow } from 'date-fns';
import { zhCN, zhTW, enUS } from 'date-fns/locale';
import { MessageCircle, Trash2 } from 'lucide-react';
import { useTranslation } from '../../utils/i18n';
import { usePhoneStore } from '../../store/usePhoneStore';
import { useState } from 'react';
import { ConfirmModal } from '../../components/ConfirmModal';

import { AppHeader } from '../../components/AppHeader';

const MACARON_COLORS = ['bg-[#FFF0F3]', 'bg-[#EAF9F9]', 'bg-[#FFF3E6]'];

export function ChatList({ onSelectChat }: { onSelectChat: (id: string) => void }) {
  const { chats, contacts, deleteChat, clearResponding } = useChatStore();
  const language = usePhoneStore((state) => state.language);
  const t = useTranslation().chat;
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const handleResetAI = () => {
    chats.forEach(chat => clearResponding(chat.id));
    alert('AI 响应锁已重置');
  };

  const getLocale = () => {
    switch (language) {
      case 'zh-CN': return zhCN;
      case 'zh-TW': return zhTW;
      default: return enUS;
    }
  };

  return (
    <div className="flex flex-col h-full bg-transparent">
      <AppHeader title={t.chats}>
        <button 
          onClick={handleResetAI}
          className="text-[10px] bg-gray-100/50 text-gray-400 px-2 py-1 rounded-full hover:bg-gray-200/50 transition-colors"
        >
          重置AI
        </button>
      </AppHeader>
      <div className="flex-1 overflow-y-auto no-scrollbar pt-2 pb-4">
        {chats.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-2">
            <MessageCircle size={48} className="opacity-50" />
            <p className="text-sm">{t.noChats}</p>
          </div>
        ) : (
          chats.map((chat, index) => {
            const lastMsg = chat.messages[chat.messages.length - 1];
            const unread = chat.messages.filter(m => !m.isRead && m.senderId !== 'user').length;
            let name = chat.name;
            let avatar = '';
            
            if (chat.type === 'single') {
              const contact = contacts.find(c => c.id === chat.participantIds[0]);
              name = contact?.name || 'Unknown';
              avatar = contact?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${name}`;
            } else {
              name = name || t.createGroup;
              avatar = chat.avatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${chat.id}`;
            }

            const bgColor = MACARON_COLORS[index % 3];

            return (
              <div 
                key={chat.id} 
                className={`flex items-center gap-4 px-4 py-3 mx-5 my-2 rounded-[1.5rem] ${bgColor} shadow-sm active:opacity-80 transition-all relative group cursor-pointer`}
                onClick={() => onSelectChat(chat.id)}
              >
                <div className="relative shrink-0 flex items-center">
                  <img src={avatar} className="w-12 h-12 rounded-full object-cover border-2 border-white/50" alt={name} />
                  {unread > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-400 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border-2 border-white">
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-1 min-w-0">
                      <h3 className="font-black text-[#6D7B8D] truncate text-base">{name}</h3>
                      {chat.type === 'single' && contacts.find(c => c.id === chat.participantIds[0])?.isSpecialCare && (
                        <span className="text-pink-400 text-xs shrink-0">❤️</span>
                      )}
                    </div>
                    {lastMsg && (
                      <span className="text-xs text-[#BAC8D9] shrink-0 ml-2 font-medium">
                        {formatDistanceToNow(lastMsg.timestamp, { addSuffix: true, locale: getLocale() })}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600/80 line-clamp-1 mt-0.5 font-medium">
                    {chat.type === 'single' && contacts.find(c => c.id === chat.participantIds[0])?.isBlocked ? (
                      <span className="text-red-400">[已拉黑] </span>
                    ) : chat.type === 'single' && contacts.find(c => c.id === chat.participantIds[0])?.blockedByUser ? (
                      <span className="text-red-400">[被拉黑] </span>
                    ) : null}
                    {lastMsg?.type === 'transfer' ? `[${t.transfer}]` : lastMsg?.type === 'redpacket' ? `[${t.redPacket}]` : lastMsg?.content || ''}
                  </p>
                </div>
                <button 
                  onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(chat.id); }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 bg-white/60 hover:bg-white/90 text-red-400 rounded-2xl opacity-0 group-hover:opacity-100 transition-all shadow-sm active:scale-90"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })
        )}
      </div>

      <ConfirmModal
        isOpen={!!deleteConfirmId}
        title="确认删除对话？"
        message="删除后将无法恢复此对话记录，确定要彻底告别这段回忆吗？"
        confirmText="确定删除"
        cancelText="留着吧"
        onConfirm={() => deleteConfirmId && deleteChat(deleteConfirmId)}
        onCancel={() => setDeleteConfirmId(null)}
        variant="pink"
      />
    </div>
  );
}
