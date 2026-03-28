import { format } from 'date-fns';
import { Battery, Wifi, Signal } from 'lucide-react';
import { usePhoneStore } from '../store/usePhoneStore';

export function StatusBar({ time }: { time: Date }) {
  const { isLocked, currentApp, homeWallpaper } = usePhoneStore();

  const getStatusColor = () => {
    if (isLocked) return 'bg-transparent';
    if (homeWallpaper.startsWith('url(')) return 'bg-white/40';
    if (homeWallpaper.includes('#FFD1DC')) return 'bg-pink-100/60';
    if (homeWallpaper.includes('#AEC6CF')) return 'bg-blue-100/60';
    if (homeWallpaper.includes('#77DD77')) return 'bg-green-100/60';
    if (homeWallpaper.includes('#FDFD96')) return 'bg-yellow-100/60';
    if (homeWallpaper.includes('#C3B1E1')) return 'bg-purple-100/60';
    return 'bg-white/60';
  };

  // If we are in an app, we might want a different status bar style (e.g., dark text)
  // For simplicity, let's keep it white with a slight text shadow or dark based on app
  const isDark = currentApp && currentApp !== 'theme';

  return (
    <div 
      className={`flex justify-between items-center px-6 pb-1 text-xs font-medium z-50 ${getStatusColor()} backdrop-blur-md ${isDark ? 'text-gray-800' : 'text-white drop-shadow-md'}`}
      style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.25rem)' }}
    >
      <div>
        {format(time, 'HH:mm')}
      </div>
      <div className="flex items-center space-x-2">
        <Signal size={14} />
        <Wifi size={14} />
        <Battery size={14} />
      </div>
    </div>
  );
}
