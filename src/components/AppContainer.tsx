import { motion, AnimatePresence } from 'motion/react';
import { usePhoneStore } from '../store/usePhoneStore';
import { SettingsApp } from '../apps/SettingsApp';
import { ChatApp } from '../apps/ChatApp';
import { MemoApp } from '../apps/MemoApp';
import { DoodleApp } from '../apps/DoodleApp';
import { AlarmApp } from '../apps/AlarmApp';
import { GomokuApp } from '../apps/GomokuApp';
import { MinesweeperApp } from '../apps/MinesweeperApp';
import { FlappyApp } from '../apps/FlappyApp';
import { ThemeApp } from '../apps/ThemeApp';
import { ForumApp } from '../apps/ForumApp';
import { WorldbookApp } from '../apps/WorldbookApp';
import { ChevronLeft } from 'lucide-react';

export function AppContainer({ appId }: { appId: string }) {
  const { closeApp, glassMode, lastChatId } = usePhoneStore();

  const renderApp = () => {
    switch (appId) {
      case 'settings': return <SettingsApp />;
      case 'chat': return <ChatApp />;
      case 'memo': return <MemoApp />;
      case 'doodle': return <DoodleApp />;
      case 'alarm': return <AlarmApp />;
      case 'gomoku': return <GomokuApp chatId={lastChatId} />;
      case 'minesweeper': return <MinesweeperApp chatId={lastChatId} />;
      case 'flappy': return <FlappyApp chatId={lastChatId} />;
      case 'theme': return <ThemeApp />;
      case 'forum': return <ForumApp />;
      case 'worldbook': return <WorldbookApp />;
      default: return <div className="p-4">App not found</div>;
    }
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center">
      <motion.div
        key={appId}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className={`
          relative flex flex-col overflow-hidden w-full h-full
          ${glassMode ? 'bg-white/40 backdrop-blur-[20px]' : 'bg-white'}
        `}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-1 overflow-hidden relative">
          {renderApp()}
        </div>
        
        {/* Home Indicator */}
        <div 
          className={`w-full flex items-center justify-center shrink-0 ${glassMode ? 'bg-transparent' : 'bg-white/80'} backdrop-blur-sm z-50`}
          style={{ paddingBottom: 'env(safe-area-inset-bottom)', height: 'calc(2rem + env(safe-area-inset-bottom))' }}
        >
          <button
            onClick={closeApp}
            className="w-1/3 h-1.5 bg-gray-300 rounded-full active:bg-gray-400 transition-colors"
          />
        </div>
      </motion.div>
    </div>
  );
}
