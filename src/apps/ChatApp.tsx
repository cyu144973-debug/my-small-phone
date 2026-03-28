import { useState } from 'react';
import { MessageCircle, Users, Compass } from 'lucide-react';
import { useChatStore } from '../store/useChatStore';
import { ChatList } from './chat/ChatList';
import { Contacts } from './chat/Contacts';
import { Moments } from './chat/Moments';
import { ChatRoom } from './chat/ChatRoom';
import { useTranslation } from '../utils/i18n';

export function ChatApp() {
  const [activeTab, setActiveTab] = useState<'chats' | 'contacts' | 'moments'>('chats');
  const { activeChatId, setActiveChatId } = useChatStore();
  const t = useTranslation().chat;

  if (activeChatId) {
    return <ChatRoom chatId={activeChatId} onBack={() => setActiveChatId(null)} />;
  }

  return (
    <div className="h-full w-full bg-transparent flex flex-col no-scrollbar">
      <div className="flex-1 overflow-y-auto no-scrollbar relative overscroll-contain scroll-touch">
        {activeTab === 'chats' && <ChatList onSelectChat={setActiveChatId} />}
        {activeTab === 'contacts' && <Contacts onStartChat={setActiveChatId} />}
        {activeTab === 'moments' && <Moments />}
      </div>
      
      <div className="h-14 bg-white/40 backdrop-blur-sm border-t border-white/10 flex items-center justify-around shrink-0 pb-safe">
        <button 
          onClick={() => setActiveTab('chats')} 
          className={`flex flex-col items-center gap-1 w-16 transition-colors ${activeTab === 'chats' ? 'text-[#07c160]' : 'text-gray-500'}`}
        >
          <MessageCircle size={24} strokeWidth={activeTab === 'chats' ? 2.5 : 2} />
          <span className="text-[10px] font-medium">{t.chats}</span>
        </button>
        <button 
          onClick={() => setActiveTab('contacts')} 
          className={`flex flex-col items-center gap-1 w-16 transition-colors ${activeTab === 'contacts' ? 'text-[#07c160]' : 'text-gray-500'}`}
        >
          <Users size={24} strokeWidth={activeTab === 'contacts' ? 2.5 : 2} />
          <span className="text-[10px] font-medium">{t.contacts}</span>
        </button>
        <button 
          onClick={() => setActiveTab('moments')} 
          className={`flex flex-col items-center gap-1 w-16 transition-colors ${activeTab === 'moments' ? 'text-[#07c160]' : 'text-gray-500'}`}
        >
          <Compass size={24} strokeWidth={activeTab === 'moments' ? 2.5 : 2} />
          <span className="text-[10px] font-medium">{t.moments}</span>
        </button>
      </div>
    </div>
  );
}
