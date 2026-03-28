import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { usePhoneStore } from '../store/usePhoneStore';
import { MessageCircle } from 'lucide-react';

export function NotificationBanner() {
  const { activeNotification, setActiveNotification, openApp, unlock } = usePhoneStore();

  useEffect(() => {
    if (activeNotification) {
      const timer = setTimeout(() => {
        setActiveNotification(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [activeNotification, setActiveNotification]);

  const handleOpen = () => {
    if (activeNotification) {
      unlock(''); // Unlock if no password
      openApp('chat');
      setActiveNotification(null);
    }
  };

  return (
    <AnimatePresence>
      {activeNotification && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 16, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          onDragEnd={(_, info) => {
            if (info.offset.y < -20) {
              setActiveNotification(null);
            }
          }}
          onClick={handleOpen}
          className="absolute left-4 right-4 z-[200] bg-white/80 dark:bg-black/60 backdrop-blur-xl rounded-3xl p-3 shadow-2xl border border-white/20 flex items-center gap-3 cursor-pointer select-none"
          style={{ top: 'env(safe-area-inset-top)' }}
        >
          <div className="relative">
            <img 
              src={activeNotification.avatar} 
              className="w-12 h-12 rounded-2xl object-cover shadow-sm" 
              alt={activeNotification.senderName} 
            />
            <div className="absolute -bottom-1 -right-1 bg-green-500 rounded-full p-1 border-2 border-white dark:border-black">
              <MessageCircle size={10} className="text-white" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-gray-900 dark:text-white truncate">
                {activeNotification.senderName}
              </span>
              <span className="text-[10px] text-gray-500 dark:text-gray-400">现在</span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-300 truncate mt-0.5">
              {activeNotification.content}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
