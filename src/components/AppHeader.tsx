import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { usePhoneStore } from '../store/usePhoneStore';

interface AppHeaderProps {
  title: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  showBack?: boolean;
  onBack?: () => void;
}

export function AppHeader({ title, children, className = '', showBack = true, onBack }: AppHeaderProps) {
  const { closeApp, homeWallpaper } = usePhoneStore();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      closeApp();
    }
  };

  const getNavColor = () => {
    if (homeWallpaper.startsWith('url(')) return 'bg-white/40';
    if (homeWallpaper.includes('#FFD1DC')) return 'bg-pink-100/60';
    if (homeWallpaper.includes('#AEC6CF')) return 'bg-blue-100/60';
    if (homeWallpaper.includes('#77DD77')) return 'bg-green-100/60';
    if (homeWallpaper.includes('#FDFD96')) return 'bg-yellow-100/60';
    if (homeWallpaper.includes('#C3B1E1')) return 'bg-purple-100/60';
    return 'bg-white/60';
  };

  return (
    <div className={`h-14 shrink-0 flex items-center px-4 z-50 ${getNavColor()} backdrop-blur-md border-b border-black/5 ${className}`}>
      {showBack && (
        <button
          onClick={handleBack}
          className="p-2 -ml-2 rounded-full active:bg-black/10 transition-colors"
        >
          <ChevronLeft size={24} className="text-gray-800" />
        </button>
      )}
      <h1 className="text-lg font-bold ml-2 text-gray-800 flex-1 truncate">{title}</h1>
      <div className="flex items-center gap-2">
        {children}
      </div>
    </div>
  );
}
