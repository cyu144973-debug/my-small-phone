import React, { useState } from 'react';
import { useChatStore } from '../store/useChatStore';
import { globalEventBus, EVENTS } from '../utils/eventBus';
import { X } from 'lucide-react';

interface PaymentFormProps {
  type: 'redPacket' | 'transfer';
  chatId: string;
  onClose: () => void;
  onPaymentSent?: (amount: number, message: string) => void;
}

export const PaymentForm: React.FC<PaymentFormProps> = ({ type, chatId, onClose, onPaymentSent }) => {
  const store = useChatStore();
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');

  const handleSend = () => {
    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) return;
    if (numAmount > store.user.walletBalance) {
      alert('余额不足');
      return;
    }

    const txId = `tx_${Date.now()}`;
    
    // Record pending transaction
    store.recordTransaction({
      id: txId,
      contactId: chatId, 
      amount: numAmount,
      status: 'pending',
      type: type === 'redPacket' ? 'redPacket' : 'send',
      message: message,
      timestamp: Date.now()
    });

    if (type === 'redPacket') {
      const chat = store.chats.find(c => c.id === chatId);
      const count = chat?.type === 'group' ? chat.participantIds.length + 1 : 2;
      store.sendRedPacket(chatId, 'user', numAmount, count, message);
    } else {
      const chat = store.chats.find(c => c.id === chatId);
      const toId = chat?.type === 'single' ? chat.participantIds[0] : 'group';
      store.transferMoney('user', toId, numAmount, chatId, message);
    }

    if (onPaymentSent) {
      onPaymentSent(numAmount, message);
    }

    onClose();
  };

  return (
    <div 
      className="modal-overlay"
      onClick={onClose}
    >
      <div 
        className="modal-card flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-bold">{type === 'redPacket' ? '发红包' : '转账'}</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full"><X size={20} /></button>
        </div>
        <input 
          type="number" 
          value={amount} 
          onChange={e => setAmount(e.target.value)} 
          placeholder="金额" 
          className="w-full p-3 border rounded-xl"
        />
        <input 
          type="text" 
          value={message} 
          onChange={e => setMessage(e.target.value)} 
          placeholder="备注/留言" 
          className="w-full p-3 border rounded-xl"
        />
        <button 
          onClick={handleSend} 
          className="w-full h-12 bg-red-500 text-white rounded-xl font-bold text-lg"
        >
          发送
        </button>
      </div>
    </div>
  );
};
