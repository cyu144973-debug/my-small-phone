import { useState } from 'react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Delete, MessageCircle } from 'lucide-react';
import { usePhoneStore } from '../store/usePhoneStore';
import { useChatStore } from '../store/useChatStore';
import { useTranslation } from '../utils/i18n';
import { globalEventBus, EVENTS } from '../utils/eventBus';

export function LockScreen({ time }: { time: Date }) {
  const { password, unlock, unlockApp, openApp } = usePhoneStore();
  const { chats, contacts } = useChatStore();
  const t = useTranslation().lockScreen;
  const [showKeypad, setShowKeypad] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);

  const playClick = () => {
    globalEventBus.publish(EVENTS.UI_CLICK);
  };

  const handleUnlockSuccess = () => {
    globalEventBus.publish(EVENTS.PLAY_SOUND, 'boot_sound');
  };

  const handleBackdoor = () => {
    playClick();
    handleUnlockSuccess();
    unlockApp();
  };

  // Get unread messages for notification cards
  const unreadNotifications = chats
    .flatMap(chat => chat.messages.filter(m => !m.isRead && m.senderId !== 'user'))
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 5);

  const handleSwipe = () => {
    playClick();
    if (password) {
      setShowKeypad(true);
    } else {
      handleUnlockSuccess();
      unlock('');
    }
  };

  const handleNotificationClick = (chatId: string) => {
    playClick();
    if (password) {
      setShowKeypad(true);
    } else {
      handleUnlockSuccess();
      unlock('');
      openApp('chat');
      // In a real app we'd navigate to the specific chat
    }
  };

  const handleKeyPress = (key: string) => {
    playClick();
    if (input.length < 4) {
      const newInput = input + key;
      setInput(newInput);
      setError(false);
      
      if (newInput.length === 4) {
        if (unlock(newInput)) {
          handleUnlockSuccess();
          // Unlocked
        } else {
          setError(true);
          setTimeout(() => setInput(''), 500);
        }
      }
    }
  };

  const handleDelete = () => {
    playClick();
    setInput(input.slice(0, -1));
    setError(false);
  };

  return (
    <div className="absolute inset-0 flex flex-col items-center text-white">
      {/* Backdoor Button */}
      <button 
        onClick={handleBackdoor}
        className="absolute top-0 right-0 w-12 h-12 z-[999] opacity-10 hover:bg-white/10 transition-colors"
        title="Backdoor"
      />
      
      <AnimatePresence>
        {!showKeypad ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -50 }}
            className="flex flex-col items-center h-full w-full pt-16 pb-12"
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            onDragEnd={(e, info) => {
              if (info.offset.y < -50) handleSwipe();
            }}
          >
            <div className="flex flex-col items-center drop-shadow-lg mb-8">
              <Lock size={20} className="mb-2 opacity-80" />
              <div className="text-7xl font-light tracking-tighter">
                {format(time, 'HH:mm')}
              </div>
              <div className="text-lg mt-2 font-medium opacity-90">
                {format(time, t.dateFormat || 'MM/dd EEEE')}
              </div>
            </div>

            {/* Notifications Area */}
            <div className="flex-1 w-full px-4 overflow-y-auto no-scrollbar space-y-2">
              <AnimatePresence>
                {unreadNotifications.map((notif) => {
                  const sender = contacts.find(c => c.id === notif.senderId);
                  return (
                    <motion.div
                      key={notif.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      onClick={() => handleNotificationClick(notif.chatId)}
                      className="bg-white/20 backdrop-blur-xl rounded-2xl p-3 border border-white/10 shadow-lg flex items-center gap-3 active:scale-95 transition-transform cursor-pointer"
                    >
                      <div className="w-10 h-10 rounded-xl bg-green-500 flex items-center justify-center shrink-0 shadow-sm">
                        <MessageCircle size={20} className="text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold truncate">{sender?.name || 'Unknown'}</span>
                          <span className="text-[10px] opacity-60">{format(notif.timestamp, 'HH:mm')}</span>
                        </div>
                        <p className="text-xs opacity-80 truncate mt-0.5">{notif.content}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            <motion.div 
              animate={{ y: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="flex flex-col items-center opacity-80 cursor-pointer mt-4"
              style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
              onClick={handleSwipe}
            >
              <div className="w-12 h-1 bg-white/50 rounded-full mb-4" />
              <span className="text-sm">{t.swipeToUnlock}</span>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center h-full w-full px-8 bg-black/40 backdrop-blur-md"
          >
            <div className="text-xl mb-6 font-medium">
              {error ? t.wrongPassword : t.enterPassword}
            </div>
            
            <div className="flex gap-4 mb-12">
              {[0, 1, 2, 3].map((i) => (
                <div 
                  key={i} 
                  className={`w-4 h-4 rounded-full border-2 ${
                    i < input.length ? 'bg-white border-white' : 'border-white/50'
                  } ${error ? 'bg-red-500 border-red-500' : ''}`}
                />
              ))}
            </div>

            <div className="grid grid-cols-3 gap-6 w-full max-w-[280px]">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                <button
                  key={num}
                  onClick={() => handleKeyPress(num.toString())}
                  className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center text-3xl font-light active:bg-white/40 transition-colors"
                >
                  {num}
                </button>
              ))}
              <div />
              <button
                onClick={() => handleKeyPress('0')}
                className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center text-3xl font-light active:bg-white/40 transition-colors"
              >
                0
              </button>
              <button
                onClick={handleDelete}
                className="w-20 h-20 rounded-full flex items-center justify-center text-3xl font-light active:bg-white/20 transition-colors"
              >
                <Delete size={28} />
              </button>
            </div>
            
            <button 
              className="mt-12 text-sm opacity-80"
              style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
              onClick={() => {
                setShowKeypad(false);
                setInput('');
                setError(false);
              }}
            >
              {t.cancel}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
