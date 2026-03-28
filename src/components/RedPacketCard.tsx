import React from 'react';
import { useChatStore, Message } from '../store/useChatStore';
import { useTranslation } from '../utils/i18n';

interface RedPacketCardProps {
  message: Message;
  chatId: string;
}

export const RedPacketCard: React.FC<RedPacketCardProps> = ({ message, chatId }) => {
  const { collectRedPacket, user, contacts } = useChatStore();
  const t = useTranslation().chat;
  const metadata = message.metadata;
  if (!metadata) return null;

  const myGrab = metadata.collectedBy?.find((c: any) => c.userId === 'user');
  const isCollected = !!myGrab;
  const isExpired = metadata.collectedBy?.length >= metadata.count;
  const isSender = message.senderId === 'user';

  const handleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isCollected && !isExpired) {
      collectRedPacket(message.id, chatId, 'user');
    }
  };

  return (
    <div 
      onClick={handleOpen}
      className={`w-60 rounded-xl overflow-hidden cursor-pointer shadow-lg transition-all active:scale-95 ${isCollected || isExpired ? 'opacity-75' : ''}`}
    >
      <div className={`p-4 flex flex-col gap-3 ${isCollected || isExpired ? 'bg-[#f2a69c]' : 'bg-[#fa5151]'}`}>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xl shadow-inner ${isCollected || isExpired ? 'bg-yellow-200/50 text-red-300' : 'bg-yellow-400 text-red-600 font-bold'}`}>
            {isCollected || isExpired ? '🧧' : '¥'}
          </div>
          <div className="text-white flex-1">
            <div className="text-[15px] font-medium leading-tight line-clamp-2">
              {metadata.message || t.redPacketGreeting}
            </div>
            {isCollected && myGrab && (
              <div className="text-xs mt-1 font-bold text-yellow-200">
                已领取 {myGrab.amount.toFixed(2)} 元
              </div>
            )}
            {isExpired && !isCollected && (
              <div className="text-xs mt-1 text-red-100 opacity-80">
                红包已领完
              </div>
            )}
          </div>
        </div>
        
        {!isCollected && !isExpired && (
          <div className="flex justify-center mt-1">
            <div className="w-12 h-12 rounded-full bg-yellow-400 flex items-center justify-center text-red-600 font-black text-xl shadow-md animate-pulse hover:scale-110 transition-transform">
              拆
            </div>
          </div>
        )}
      </div>
      
      <div className="bg-white px-3 py-2 flex justify-between items-center border-t border-gray-100">
        <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">{t.wechatRedPacket}</span>
        {isSender && (
          <span className="text-[10px] text-gray-400">
            {metadata.collectedBy?.length || 0}/{metadata.count} 已领
          </span>
        )}
      </div>

      {/* 领取详情 (仅在领完或已领时显示) */}
      {(isCollected || isExpired) && metadata.collectedBy && metadata.collectedBy.length > 0 && (
        <div className="bg-gray-50/80 px-3 py-2 border-t border-gray-100 max-h-24 overflow-y-auto no-scrollbar">
          <div className="text-[10px] text-gray-400 mb-1">领取详情</div>
          <div className="space-y-1">
            {metadata.collectedBy.map((c: any) => {
              const u = c.userId === 'user' ? user : contacts.find(ct => ct.id === c.userId);
              return (
                <div key={c.userId} className="flex items-center justify-between text-[10px]">
                  <div className="flex items-center gap-1">
                    <img src={u?.avatar} className="h-4 w-4 rounded-full object-cover" alt="" />
                    <span className="text-gray-600 truncate max-w-[80px]">{u?.name}</span>
                  </div>
                  <span className="text-gray-400 font-mono">{c.amount.toFixed(2)}元</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
