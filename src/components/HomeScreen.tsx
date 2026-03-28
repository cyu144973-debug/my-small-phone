import { format } from 'date-fns';
import { motion } from 'motion/react';
import { 
  Book, PenTool, MessageSquare, Clock, 
  Gamepad2, Bomb, Bird, Palette, 
  Share2, Users, Settings, BookOpen
} from 'lucide-react';
import { usePhoneStore } from '../store/usePhoneStore';
import { useTranslation } from '../utils/i18n';
import { globalEventBus, EVENTS } from '../utils/eventBus';

const apps = [
  { id: 'memo', icon: Book, color: 'bg-[#fad6b5]', text: 'text-white' },
  { id: 'doodle', icon: PenTool, color: 'bg-[#faadac]', text: 'text-white' },
  { id: 'chat', icon: MessageSquare, color: 'bg-[#b6e3e7]', text: 'text-white' },
  { id: 'alarm', icon: Clock, color: 'bg-[#fcdfe5]', text: 'text-white' },
  { id: 'gomoku', icon: Gamepad2, color: 'bg-[#daf1ee]', text: 'text-white' },
  { id: 'minesweeper', icon: Bomb, color: 'bg-[#fad6b5]', text: 'text-white' },
  { id: 'flappy', icon: Bird, color: 'bg-[#faadac]', text: 'text-white' },
  { id: 'theme', icon: Palette, color: 'bg-[#b6e3e7]', text: 'text-white' },
  { id: 'xiaohongshu', icon: Share2, color: 'bg-[#fcdfe5]', text: 'text-white' },
  { id: 'forum', icon: Users, color: 'bg-[#daf1ee]', text: 'text-white' },
  { id: 'worldbook', icon: BookOpen, color: 'bg-[#fad6b5]', text: 'text-white' },
  { id: 'settings', icon: Settings, color: 'bg-[#b6e3e7]', text: 'text-white' },
];

export function HomeScreen({ time }: { time: Date }) {
  const { openApp, setExternalAppOpen, forumNotification, iconOpacity } = usePhoneStore();
  const t = useTranslation().home as Record<string, string>;

  const handleAppClick = (appId: string) => {
    globalEventBus.publish(EVENTS.UI_CLICK);
    if (appId === 'xiaohongshu') {
      // Try to open the native app using deep link
      const scheme = 'xhsdiscover://';
      const fallbackUrl = 'https://www.xiaohongshu.com';
      
      setExternalAppOpen(true);
      const start = Date.now();
      window.location.href = scheme;
      
      // Fallback logic: if the app doesn't open within 2.5 seconds, redirect to the web version
      setTimeout(() => {
        if (Date.now() - start < 3000) {
          window.open(fallbackUrl, '_blank');
        }
      }, 2500);
      return;
    }
    openApp(appId);
  };

  const playNote = (note: string) => {
    globalEventBus.publish(EVENTS.PLAY_SOUND, note);
  };

  return (
    <div 
      className="h-screen w-full overflow-hidden !important touch-none absolute inset-0 p-6 flex flex-col"
      onWheel={(e) => { e.preventDefault(); e.stopPropagation(); }}
      style={{ opacity: iconOpacity }}
    >
      {/* Widgets Area */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {/* 2x2 Time & Date Widget */}
        <div 
          onClick={() => playNote('note_a')}
          className="col-span-2 row-span-2 bg-[#fcdfe5] rounded-3xl p-4 flex flex-col justify-center items-center shadow-sm border-4 border-white text-gray-700 relative overflow-hidden active:scale-95 transition-transform cursor-pointer"
        >
          <div className="text-4xl font-bold tracking-tighter z-10">
            {format(time, 'HH:mm')}
          </div>
          <div className="text-sm font-medium opacity-80 mt-1 z-10">
            {format(time, 'MM/dd EEE')}
          </div>
          {/* Pixel Cloud */}
          <svg viewBox="0 0 16 11" className="w-12 h-12 absolute -bottom-2 -left-2 opacity-50" shapeRendering="crispEdges">
            <path fill="#ffffff" d="M5 3h4v2H5z M9 1h4v4H9z M13 3h2v4h-2z M3 5h2v4H3z M5 5h8v4H5z" />
          </svg>
        </div>

        {/* 2x2 Pixel Heart Widget */}
        <div 
          onClick={() => playNote('note_b')}
          className="col-span-2 row-span-2 bg-[#daf1ee] rounded-3xl p-4 flex flex-col justify-center items-center shadow-sm border-4 border-white text-gray-700 relative overflow-hidden active:scale-95 transition-transform cursor-pointer"
        >
          <svg viewBox="0 0 11 11" className="w-14 h-14 z-10 drop-shadow-sm" shapeRendering="crispEdges">
            <path fill="#faadac" d="M2 2h2v1H2z M7 2h2v1H7z M1 3h4v1H1z M6 3h4v1H6z M0 4h11v2H0z M1 6h9v1H1z M2 7h7v1H2z M3 8h5v1H3z M4 9h3v1H4z M5 10h1v1H5z" />
          </svg>
          <div className="text-xs font-bold mt-2 text-[#faadac] z-10">{t.haveANiceDay}</div>
        </div>

        {/* 2x2 Pixel Flower Widget */}
        <div 
          onClick={() => playNote('note_c')}
          className="col-span-2 row-span-2 bg-[#fad6b5] rounded-3xl p-4 flex flex-col justify-center items-center shadow-sm border-4 border-white text-gray-700 relative overflow-hidden active:scale-95 transition-transform cursor-pointer"
        >
          <svg viewBox="0 0 11 11" className="w-14 h-14 z-10 drop-shadow-sm" shapeRendering="crispEdges">
            <path fill="#ffffff" d="M4 0h3v3H4z M0 4h3v3H0z M8 4h3v3H8z M4 8h3v3H4z" />
            <path fill="#faadac" d="M4 4h3v3H4z" />
          </svg>
          <div className="text-xs font-bold mt-2 text-white z-10">{t.bloom}</div>
        </div>

        {/* 2x2 Pixel Star Widget */}
        <div 
          onClick={() => playNote('note_d')}
          className="col-span-2 row-span-2 bg-[#b6e3e7] rounded-3xl p-4 flex flex-col justify-center items-center shadow-sm border-4 border-white text-gray-700 relative overflow-hidden active:scale-95 transition-transform cursor-pointer"
        >
          <svg viewBox="0 0 15 15" className="w-14 h-14 z-10 drop-shadow-sm" shapeRendering="crispEdges">
            <path fill="#fbf1d7" d="M7 0h1v5H7z M0 7h15v1H0z M7 10h1v5H7z M3 3h2v2H3z M10 3h2v2h-2z M3 10h2v2H3z M10 10h2v2h-2z" />
            <path fill="#fad6b5" d="M6 6h3v3H6z" />
          </svg>
          <div className="text-xs font-bold mt-2 text-white z-10">{t.shine}</div>
        </div>
      </div>

      {/* App Grid */}
      <div 
        className="grid grid-cols-4 gap-x-4 gap-y-6"
        style={{ paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))' }}
      >
        {apps.map((app) => (
          <motion.button
            key={app.id}
            whileTap={{ scale: 0.9 }}
            onClick={() => handleAppClick(app.id)}
            className="flex flex-col items-center gap-1.5 select-none relative"
          >
            <div 
              className={`w-14 h-14 rounded-2xl ${app.color} flex items-center justify-center shadow-sm border-2 border-white relative`}
              draggable="false"
            >
              <app.icon size={26} className={app.text} strokeWidth={2} />
              {app.id === 'forum' && forumNotification && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-white shadow-sm" />
              )}
            </div>
            <span className="text-[11px] font-bold text-gray-600 drop-shadow-sm truncate w-full text-center">
              {t[app.id]}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
