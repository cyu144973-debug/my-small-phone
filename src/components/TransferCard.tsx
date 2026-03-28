import React from 'react';
import { useChatStore, Message } from '../store/useChatStore';
import { useTranslation } from '../utils/i18n';

interface TransferCardProps {
  message: Message;
  chatId: string;
}

export const TransferCard: React.FC<TransferCardProps> = ({ message, chatId }) => {
  const { acceptTransfer, refundTransfer, user, contacts } = useChatStore();
  const t = useTranslation().chat;
  const metadata = message.metadata;
  if (!metadata) return null;

  const isMe = message.senderId === 'user';
  const isAccepted = metadata.accepted;
  const isRefunded = metadata.refunded;
  const isPending = !isAccepted && !isRefunded;

  const handleAccept = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isMe && isPending) {
      acceptTransfer(message.id, chatId);
    }
  };

  const handleRefund = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isMe && isPending) {
      refundTransfer(message.id, chatId);
    }
  };

  return (
    <div 
      className={`w-56 rounded-xl overflow-hidden shadow-lg transition-all ${!isPending ? 'opacity-80' : ''}`}
    >
      <div className={`p-4 flex items-center gap-3 ${!isPending ? 'bg-[#f39c12]/40' : 'bg-[#f39c12]'}`}>
        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xl shadow-inner ${!isPending ? 'bg-gray-200/50 text-gray-400' : 'bg-white/30 text-white font-bold'}`}>
          ¥
        </div>
        <div className="text-white flex-1">
          <div className={`text-lg font-bold leading-tight ${!isPending ? 'text-gray-500' : 'text-white'}`}>
            ¥{metadata.amount.toFixed(2)}
          </div>
          <div className={`text-sm mt-0.5 ${!isPending ? 'text-gray-400' : 'text-white/90'}`}>
            {metadata.memo || t.wechatTransfer}
          </div>
          <div className={`text-[10px] mt-1 ${!isPending ? 'text-gray-400' : 'text-white/70'}`}>
            {isAccepted ? t.accepted : isRefunded ? t.refunded : isMe ? t.transferToOther : t.transferToYou}
          </div>
        </div>
      </div>
      
      <div className="bg-white px-3 py-2 flex justify-between items-center border-t border-gray-100">
        <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">{t.wechatTransfer}</span>
        {!isMe && isPending && (
          <div className="flex gap-2">
            <button 
              onClick={handleAccept}
              className="text-[10px] text-blue-500 font-bold hover:bg-blue-50 px-2 py-1 rounded transition-colors"
            >
              {t.accepted}
            </button>
            <button 
              onClick={handleRefund}
              className="text-[10px] text-red-500 font-bold hover:bg-red-50 px-2 py-1 rounded transition-colors"
            >
              {t.refunded}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
