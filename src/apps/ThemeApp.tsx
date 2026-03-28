import React, { useRef, useState } from 'react';
import { usePhoneStore, FontFamily } from '../store/usePhoneStore';
import { Check, ImagePlus, ChevronDown, ChevronUp, Type, Sparkles } from 'lucide-react';
import { useTranslation } from '../utils/i18n';
import { motion, AnimatePresence } from 'motion/react';

const wallpapers = [
  { id: 'macaron-1', bg: 'linear-gradient(135deg, #FFD1DC 0%, #AEC6CF 100%)' },
  { id: 'macaron-2', bg: 'linear-gradient(135deg, #FDFD96 0%, #77DD77 100%)' },
  { id: 'macaron-3', bg: 'linear-gradient(135deg, #C3B1E1 0%, #FFB347 100%)' },
  { id: 'macaron-4', bg: 'linear-gradient(135deg, #FFD1DC 0%, #FDFD96 100%)' },
  { id: 'macaron-5', bg: 'linear-gradient(135deg, #AEC6CF 0%, #C3B1E1 100%)' },
  { id: 'img-1', bg: 'url(/picture/12b0502cbbbb51526fb4379ac2e40b9.jpg)' },
  { id: 'img-2', bg: 'url(/picture/1921553da1891ac4a1c360d6b14c0c5.jpg)' },
  { id: 'img-3', bg: 'url(/picture/3023f94ed1f181163505bfb7e15f607.jpg)' },
  { id: 'img-4', bg: 'url(/picture/69fd671a23c713a68c95922ead0fc92.jpg)' },
  { id: 'img-5', bg: 'url(/picture/7d49d67146b0e3cac915cbf743812aa.jpg)' },
  { id: 'img-6', bg: 'url(/picture/af6dc8d69fddcff00db6b3c07132a64.jpg)' },
  { id: 'img-7', bg: 'url(/picture/b0234a009c54027e410d72548e9d6b4.jpg)' },
  { id: 'img-8', bg: 'url(/picture/c49215b6f1c0e66ea4e4bb6b767f7d5.jpg)' },
  { id: 'img-9', bg: 'url(/picture/d93b21a05c12497ee962f1ac923e6ba.jpg)' },
  { id: 'img-10', bg: 'url(/picture/e7515decd7765a0fd776914e8718126.jpg)' },
];

const fonts: { id: FontFamily; labelKey: string; className: string }[] = [
  { id: 'sans', labelKey: 'fontSans', className: 'font-sans' },
  { id: 'serif', labelKey: 'fontSerif', className: 'font-serif' },
  { id: 'mono', labelKey: 'fontMono', className: 'font-mono' },
  { id: 'handwriting', labelKey: 'fontHandwriting', className: 'font-handwriting' },
  { id: 'cute', labelKey: 'fontCute', className: 'font-cute' },
];

import { AppHeader } from '../components/AppHeader';

export function ThemeApp() {
  const { 
    homeWallpaper, setHomeWallpaper, 
    lockWallpaper, setLockWallpaper,
    fontFamily, setFontFamily,
    glassMode, setGlassMode,
    iconOpacity, setIconOpacity,
    wallpaperBlur, setWallpaperBlur
  } = usePhoneStore();
  
  const [activeTab, setActiveTab] = useState<'home' | 'lock'>('home');
  const [showPresets, setShowPresets] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const t = useTranslation().theme;

  const currentWallpaper = activeTab === 'home' ? homeWallpaper : lockWallpaper;
  const setWallpaper = activeTab === 'home' ? setHomeWallpaper : setLockWallpaper;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setWallpaper(`url(${reader.result})`);
      };
      reader.readAsDataURL(file);
    }
  };

  const isCustomWallpaper = currentWallpaper.startsWith('url(');

  return (
    <div className="h-full w-full bg-transparent flex flex-col">
      <AppHeader title={t.title} />

      <div className="flex-1 overflow-y-auto no-scrollbar px-6 pb-8 space-y-8 pt-4">
        {/* Wallpaper Tabs */}
        <div className="space-y-4">
          <div className="flex bg-gray-100/50 backdrop-blur-sm p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('home')}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${activeTab === 'home' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500'}`}
            >
              {t.homeWallpaper}
            </button>
            <button
              onClick={() => setActiveTab('lock')}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${activeTab === 'lock' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500'}`}
            >
              {t.lockWallpaper}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="relative aspect-[9/16] rounded-2xl shadow-sm border-2 border-dashed border-gray-300 bg-gray-50/50 flex flex-col items-center justify-center text-gray-400 hover:bg-gray-100/50 transition-colors active:scale-95 overflow-hidden"
              style={{ 
                borderColor: isCustomWallpaper ? '#3B82F6' : undefined,
                borderStyle: isCustomWallpaper ? 'solid' : 'dashed'
              }}
            >
              {isCustomWallpaper ? (
                <div 
                  className="absolute inset-0 bg-cover bg-center" 
                  style={{ backgroundImage: currentWallpaper }} 
                />
              ) : (
                <>
                  <ImagePlus size={28} className="mb-2" />
                  <span className="text-xs font-medium">{t.custom}</span>
                </>
              )}
              {isCustomWallpaper && (
                <div className="absolute bottom-2 right-2 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center text-white shadow-md z-10">
                  <Check size={12} />
                </div>
              )}
            </button>
            <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />

            <div className="aspect-[9/16] rounded-2xl border-2 border-gray-100/20 bg-gray-50/30 flex flex-col items-center justify-center p-4 text-center backdrop-blur-sm">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 mb-2">
                <Sparkles size={24} />
              </div>
              <span className="text-xs font-medium text-gray-600">Preview</span>
              <div className="mt-2 w-full h-1 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 w-2/3" />
              </div>
            </div>
          </div>
        </div>

        {/* Preset Wallpapers (Collapsible) */}
        <div className="space-y-3">
          <button 
            onClick={() => setShowPresets(!showPresets)}
            className="w-full flex items-center justify-between py-2 border-b border-gray-100/20"
          >
            <span className="font-semibold text-gray-700">{t.preset}</span>
            {showPresets ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
          </button>
          
          <AnimatePresence>
            {showPresets && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-3 gap-3 pt-2">
                  {wallpapers.map((wp) => (
                    <button
                      key={wp.id}
                      onClick={() => setWallpaper(wp.bg)}
                      className="relative aspect-[9/16] rounded-xl shadow-sm border-2 overflow-hidden transition-transform active:scale-95"
                      style={{ 
                        backgroundImage: wp.bg.includes('gradient') ? wp.bg : (wp.bg.startsWith('url') ? wp.bg : 'none'),
                        backgroundColor: wp.bg.includes('gradient') || wp.bg.startsWith('url') ? 'transparent' : wp.bg,
                        backgroundSize: wp.bg.startsWith('url') ? 'cover' : 'auto',
                        backgroundPosition: wp.bg.startsWith('url') ? 'center' : 'initial',
                        borderColor: currentWallpaper === wp.bg ? '#3B82F6' : 'transparent'
                      }}
                    >
                      {currentWallpaper === wp.bg && (
                        <div className="absolute bottom-2 right-2 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center text-white shadow-md">
                          <Check size={10} />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Glassmorphism Toggle */}
        <div className="flex items-center justify-between p-4 bg-white/40 backdrop-blur-sm rounded-2xl border border-white/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-blue-500">
              <div className="w-6 h-6 rounded-full border-2 border-current border-dashed" />
            </div>
            <div>
              <span className="font-medium text-gray-800 block">{t.glassMode}</span>
              <span className="text-xs text-gray-500">Frosted glass effect</span>
            </div>
          </div>
          <button
            onClick={() => setGlassMode(!glassMode)}
            className={`w-12 h-6 rounded-full transition-colors relative ${glassMode ? 'bg-blue-500' : 'bg-gray-300'}`}
          >
            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${glassMode ? 'left-7' : 'left-1'}`} />
          </button>
        </div>

        {/* Icon Opacity Slider */}
        <div className="p-4 bg-white/40 backdrop-blur-sm rounded-2xl border border-white/20 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-medium text-gray-800">图标不透明度</span>
            <span className="text-sm font-bold text-blue-500">{Math.round(iconOpacity * 100)}%</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="1"
            step="0.05"
            value={iconOpacity}
            onChange={(e) => setIconOpacity(parseFloat(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
        </div>

        {/* Wallpaper Blur Slider */}
        <div className="p-4 bg-white/40 backdrop-blur-sm rounded-2xl border border-white/20 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-medium text-gray-800">壁纸模糊程度</span>
            <span className="text-sm font-bold text-blue-500">{Math.round(wallpaperBlur * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="0.5"
            step="0.05"
            value={wallpaperBlur}
            onChange={(e) => setWallpaperBlur(parseFloat(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
        </div>

        {/* Font Selection */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Type size={20} className="text-gray-700" />
            <span className="font-semibold text-gray-700">{t.fontFamily}</span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {fonts.map((f) => (
              <button
                key={f.id}
                onClick={() => setFontFamily(f.id)}
                className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${fontFamily === f.id ? 'border-blue-500 bg-blue-50/50 backdrop-blur-sm shadow-sm' : 'border-white/20 bg-white/30 backdrop-blur-sm hover:border-white/40'}`}
              >
                <span className={`text-lg ${f.className}`}>{t[f.labelKey as keyof typeof t]}</span>
                {fontFamily === f.id && <Check size={20} className="text-blue-500" />}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
