import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Language = 'zh-CN' | 'zh-TW' | 'en';
export type FontFamily = 'sans' | 'serif' | 'mono' | 'handwriting' | 'cute';

export interface ApiConfig {
  url: string;
  key: string;
  platform: string; // 'siliconflow' | 'openai' | 'deepseek'
  model: string;
}

export interface PersonalInfo {
  username: string;
  avatar: string;
}

export interface Alarm {
  id: string;
  time: string;
  label: string;
  enabled: boolean;
}

interface PhoneState {
  isLocked: boolean;
  password: string | null;
  currentApp: string | null;
  homeWallpaper: string;
  lockWallpaper: string;
  fontFamily: FontFamily;
  glassMode: boolean;
  iconOpacity: number;
  wallpaperBlur: number;
  language: Language;
  apiConfig: ApiConfig;
  personalInfo: PersonalInfo;
  usageStats: Record<string, number>;
  lastUsageNotifyTime: number;
  hasUsageAccess: boolean;
  globalAlert: { title: string; content: string; avatar: string; appId?: string; fullContent?: string } | null;
  activeNotification: { id: string; senderName: string; avatar: string; content: string; chatId: string } | null;
  lastChatId: string | null;
  alarms: Alarm[];
  notificationPermissionGranted: boolean;
  isExternalAppOpen: boolean;
  
  // Forum State
  isForumRestarted: boolean;
  forumNotification: boolean;
  
  // Actions
  unlock: (pwd: string) => boolean;
  unlockApp: () => void;
  lock: () => void;
  setPassword: (pwd: string) => void;
  openApp: (appId: string, chatId?: string) => void;
  closeApp: () => void;
  setExternalAppOpen: (open: boolean) => void;
  setHomeWallpaper: (wallpaper: string) => void;
  setLockWallpaper: (wallpaper: string) => void;
  setFontFamily: (font: FontFamily) => void;
  setGlassMode: (mode: boolean) => void;
  setIconOpacity: (opacity: number) => void;
  setWallpaperBlur: (blur: number) => void;
  setLanguage: (lang: Language) => void;
  setApiConfig: (config: ApiConfig) => void;
  setPersonalInfo: (info: PersonalInfo) => void;
  updateUsageTime: (appId: string, seconds: number) => void;
  resetUsageTime: (appId: string) => void;
  setUsageAccess: (granted: boolean) => void;
  setGlobalAlert: (alert: PhoneState['globalAlert']) => void;
  setLastUsageNotifyTime: (time: number) => void;
  setActiveNotification: (notification: PhoneState['activeNotification']) => void;
  setLastChatId: (chatId: string | null) => void;
  addAlarm: (alarm: Omit<Alarm, 'id'>) => void;
  toggleAlarm: (id: string) => void;
  updateAlarm: (id: string, alarm: Partial<Alarm>) => void;
  deleteAlarm: (id: string) => void;
  setNotificationPermission: (granted: boolean) => void;
  
  setIsForumRestarted: (isRestarted: boolean) => void;
  setForumNotification: (show: boolean) => void;
}

export const usePhoneStore = create<PhoneState>()(
  persist(
    (set, get) => ({
      isLocked: true,
      password: null,
      currentApp: null,
      homeWallpaper: '#FFF5F7',
      lockWallpaper: '#FFF5F7',
      fontFamily: 'sans',
      glassMode: false,
      iconOpacity: 0.9,
      wallpaperBlur: 0,
      language: 'zh-CN',
      apiConfig: { url: 'https://api.siliconflow.cn/v1', key: '', platform: 'siliconflow', model: 'deepseek-ai/DeepSeek-V3' },
      personalInfo: { username: 'User', avatar: 'https://i.pravatar.cc/150?u=user' },
      usageStats: {},
      lastUsageNotifyTime: 0,
      hasUsageAccess: false,
      globalAlert: null,
      activeNotification: null,
      lastChatId: null,
      alarms: [
        { id: '1', time: '07:00', label: '起床', enabled: true },
        { id: '2', time: '08:30', label: '会议', enabled: false },
      ],
      notificationPermissionGranted: false,
      isExternalAppOpen: false,

      isForumRestarted: true,
      forumNotification: false,

      unlock: (pwd) => {
        const { password } = get();
        if (!password || password === pwd) {
          get().unlockApp();
          return true;
        }
        return false;
      },
      unlockApp: () => set({ isLocked: false, currentApp: null, isForumRestarted: true }),
      lock: () => set({ isLocked: true, currentApp: null, isForumRestarted: true }),
      setPassword: (pwd) => set({ password: pwd }),
      openApp: (appId, chatId) => set({ currentApp: appId, lastChatId: chatId || null }),
      closeApp: () => set({ currentApp: null }),
      setExternalAppOpen: (isExternalAppOpen) => set({ isExternalAppOpen }),
      setHomeWallpaper: (homeWallpaper) => set({ homeWallpaper }),
      setLockWallpaper: (lockWallpaper) => set({ lockWallpaper }),
      setFontFamily: (fontFamily) => set({ fontFamily }),
      setGlassMode: (glassMode) => set({ glassMode }),
      setIconOpacity: (iconOpacity) => set({ iconOpacity }),
      setWallpaperBlur: (wallpaperBlur) => set({ wallpaperBlur }),
      setLanguage: (language) => set({ language }),
      setApiConfig: (apiConfig) => set({ apiConfig }),
      setPersonalInfo: (personalInfo) => set({ personalInfo }),
      updateUsageTime: (appId, seconds) => set((state) => ({
        usageStats: {
          ...state.usageStats,
          [appId]: (state.usageStats[appId] || 0) + seconds
        }
      })),
      resetUsageTime: (appId) => set((state) => ({
        usageStats: {
          ...state.usageStats,
          [appId]: 0
        }
      })),
      setUsageAccess: (hasUsageAccess) => set({ hasUsageAccess }),
      setGlobalAlert: (globalAlert) => set({ globalAlert }),
      setLastUsageNotifyTime: (lastUsageNotifyTime) => set({ lastUsageNotifyTime }),
      setActiveNotification: (activeNotification) => set({ activeNotification }),
      setLastChatId: (lastChatId) => set({ lastChatId }),
      addAlarm: (alarm) => set((state) => ({
        alarms: [...state.alarms, { ...alarm, id: Date.now().toString() }]
      })),
      toggleAlarm: (id) => set((state) => ({
        alarms: state.alarms.map(a => a.id === id ? { ...a, enabled: !a.enabled } : a)
      })),
      updateAlarm: (id, alarm) => set((state) => ({
        alarms: state.alarms.map(a => a.id === id ? { ...a, ...alarm } : a)
      })),
      deleteAlarm: (id) => set((state) => ({
        alarms: state.alarms.filter(a => a.id !== id)
      })),
      setNotificationPermission: (notificationPermissionGranted) => set({ notificationPermissionGranted }),
      
      setIsForumRestarted: (isRestarted: boolean) => set({ isForumRestarted: isRestarted }),
      setForumNotification: (show: boolean) => set({ forumNotification: show }),
    }),
    {
      name: 'phone-os-storage',
    }
  )
);
