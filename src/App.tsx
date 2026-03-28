/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState, useRef } from "react";
import { AnimatePresence } from "motion/react";
import { usePhoneStore } from "./store/usePhoneStore";
import { usePhoneDataStore } from "./store/usePhoneDataStore";
import { useChatStore } from "./store/useChatStore";
import { triggerAiResponse, generateAiResponse } from "./utils/chatAi";
import { LockScreen } from "./components/LockScreen";
import { HomeScreen } from "./components/HomeScreen";
import { AppContainer } from "./components/AppContainer";
import { StatusBar } from "./components/StatusBar";
import { motion } from "motion/react";
import { X, Shield } from "lucide-react";
import { NotificationBanner } from "./components/NotificationBanner";
import {
  requestNotificationPermission,
  showNotification,
} from "./utils/capacitorNotification";
import { messageScheduler } from "./utils/messageScheduler";
import { soundManager } from "./utils/SoundManager";
import { globalEventBus, EVENTS } from "./utils/eventBus";
import {
  resetUsageTimer,
  addChatNotificationListener,
  addAiMessageListener,
  setApiKey,
} from "./utils/usageMonitor";

export default function App() {
  const {
    isLocked,
    currentApp,
    homeWallpaper,
    lockWallpaper,
    fontFamily,
    globalAlert,
    setGlobalAlert,
    setNotificationPermission,
    hasUsageAccess,
    updateUsageTime,
    resetUsageTime,
    usageStats,
    isExternalAppOpen,
    setExternalAppOpen,
    lock,
    setIsForumRestarted,
    alarms,
    toggleAlarm,
    activeNotification,
    wallpaperBlur,
    lastUsageNotifyTime,
    setLastUsageNotifyTime,
    openApp,
    setUsageAccess,
  } = usePhoneStore();
  const { worldbookCards, setWorldbookCards, setForumPosts } =
    usePhoneDataStore();
  const { contacts, chats, updateChat, aiUnblockUser } = useChatStore();
  const [time, setTime] = useState(new Date());
  const [isHydrated, setIsHydrated] = useState(false);
  const [showPermissionGuide, setShowPermissionGuide] = useState(false);
  const [showSettingsMock, setShowSettingsMock] = useState(false);
  const [mockSettingsType, setMockSettingsType] = useState<
    "usage" | "battery" | "autostart"
  >("usage");

  // Track triggered alarms to avoid repeating in the same minute
  const triggeredAlarmsRef = useRef<Set<string>>(new Set());

  // Data Migration Logic
  useEffect(() => {
    if (isHydrated) {
      // If the new store is essentially empty (only has the built-in card or is empty)
      if (worldbookCards.length <= 1) {
        const oldStorage = localStorage.getItem("phone-os-storage");
        if (oldStorage) {
          try {
            const parsed = JSON.parse(oldStorage);
            const oldWorldbook = parsed.state?.worldbookCards;
            const oldForum = parsed.state?.forumPosts;

            if (
              oldWorldbook &&
              Array.isArray(oldWorldbook) &&
              oldWorldbook.length > 0
            ) {
              console.log(
                "Migrating worldbook cards from LocalStorage to IndexedDB...",
              );
              // Filter out duplicates if any
              const newCards = [...worldbookCards];
              oldWorldbook.forEach((card) => {
                if (!newCards.find((c) => c.id === card.id)) {
                  newCards.push(card);
                }
              });
              setWorldbookCards(newCards);
            }

            if (oldForum && Array.isArray(oldForum) && oldForum.length > 0) {
              console.log(
                "Migrating forum posts from LocalStorage to IndexedDB...",
              );
              setForumPosts(oldForum);
            }
          } catch (e) {
            console.error("Migration failed:", e);
          }
        }
      }
    }
  }, [isHydrated, worldbookCards.length, setWorldbookCards, setForumPosts]);

  useEffect(() => {
    // Check hydration status
    const checkHydration = () => {
      if (usePhoneStore.persist.hasHydrated()) {
        setIsHydrated(true);
        // Startup check for usage permission
        const state = usePhoneStore.getState();
        if (!state.hasUsageAccess) {
          setShowPermissionGuide(true);
        }
      } else {
        setTimeout(checkHydration, 10);
      }
    };
    checkHydration();

    const unsubscribe = globalEventBus.subscribe(
      EVENTS.SHOW_PERMISSION_GUIDE,
      () => {
        setShowPermissionGuide(true);
      },
    );

    // Initialize SoundManager
    soundManager.init();

    // Set API key for native layer
    if ((import.meta as any).env.VITE_GEMINI_API_KEY) {
      setApiKey((import.meta as any).env.VITE_GEMINI_API_KEY);
    } else if (process.env.GEMINI_API_KEY) {
      setApiKey(process.env.GEMINI_API_KEY);
    }

    // Force lock on startup
    lock();
    // Reset current route to home
    localStorage.setItem("currentRoute", "/home");
    // Ensure forum restarts on next open
    setIsForumRestarted(true);

    const timer = setInterval(() => {
      const now = new Date();
      setTime(now);

      // Check alarms
      const currentHours = now.getHours().toString().padStart(2, "0");
      const currentMinutes = now.getMinutes().toString().padStart(2, "0");
      const timeString = `${currentHours}:${currentMinutes}`;

      const phoneStore = usePhoneStore.getState();
      phoneStore.alarms.forEach((alarm) => {
        if (
          alarm.enabled &&
          alarm.time === timeString &&
          !triggeredAlarmsRef.current.has(alarm.id)
        ) {
          // Trigger alarm
          triggeredAlarmsRef.current.add(alarm.id);
          globalEventBus.publish(EVENTS.PLAY_SOUND, "alarm_long");

          setGlobalAlert({
            title: "闹钟",
            content: alarm.label,
            avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=alarm",
            appId: "alarm",
          });

          // Web Notification for background
          if (document.hidden) {
            showNotification(
              "闹钟: " + alarm.label,
              "时间到了！",
              parseInt(alarm.id),
            );
          }
        }
      });

      // Clear triggered alarms when minute changes
      if (now.getSeconds() === 0) {
        triggeredAlarmsRef.current.clear();
      }
    }, 1000);

    // Start message scheduler
    messageScheduler.start();

    // Request notification permission
    requestNotificationPermission().then((granted) => {
      setNotificationPermission(granted);
    });

    // Handle app state change for timer reset
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        console.log("App became active, resetting usage timer");
        resetUsageTimer();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Handle chat notification clicks
    const chatNotificationListener = addChatNotificationListener((chatId) => {
      console.log("Chat notification clicked, opening chat:", chatId);
      const phoneStore = usePhoneStore.getState();
      const chatStore = useChatStore.getState();

      phoneStore.unlockApp();
      phoneStore.openApp("chat");
      chatStore.setActiveChatId(chatId);
    });

    // Handle foreground AI messages from WebSocket
    const aiMessageListener = addAiMessageListener((messageJson) => {
      try {
        const data = JSON.parse(messageJson);
        const { chatId, senderId, content } = data;
        if (chatId && senderId && content) {
          const chatStore = useChatStore.getState();
          chatStore.sendMessage(chatId, {
            chatId,
            senderId,
            content,
            type: "text",
          });
        }
      } catch (e) {
        console.error("Failed to parse incoming AI message:", e);
      }
    });

    return () => {
      clearInterval(timer);
      messageScheduler.stop();
      unsubscribe();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (chatNotificationListener) {
        // @ts-ignore
        chatNotificationListener.then?.((l) => l.remove());
      }
      if (aiMessageListener) {
        // @ts-ignore
        aiMessageListener.then?.((l) => l.remove());
      }
    };
  }, []);

  // Handle active notification for Web Notification
  useEffect(() => {
    if (activeNotification && document.hidden) {
      showNotification(
        activeNotification.senderName,
        activeNotification.content,
        parseInt(activeNotification.id),
      );
    }
  }, [activeNotification]);

  // Play app open sound
  useEffect(() => {
    if (currentApp && currentApp !== "home") {
      globalEventBus.publish(EVENTS.APP_OPENED);
    }
  }, [currentApp]);

  // Background usage tracking
  useEffect(() => {
    if (!hasUsageAccess) return;

    const interval = setInterval(() => {
      if (currentApp && currentApp !== "chat" && currentApp !== "home") {
        updateUsageTime(currentApp, 1);

        // Check threshold (30 mins = 1800s)
        const currentTime = (usageStats[currentApp] || 0) + 1;
        const now = Date.now();
        const timeSinceLastNotify = now - lastUsageNotifyTime;

        if (currentTime >= 1800 && timeSinceLastNotify > 30 * 60 * 1000) {
          // ALWAYS update lastNotifyTime and reset usage to prevent spamming
          setLastUsageNotifyTime(now);
          resetUsageTime(currentApp);

          // 50% probability to actually trigger the notification
          if (Math.random() < 0.5) {
            const mainPersona = worldbookCards.find((c) => c.isMainEntry);
            const activeAi = contacts.find((c) => c.isSpecialCare);

            if (mainPersona || activeAi) {
              const persona = mainPersona
                ? mainPersona.content
                : activeAi?.persona || "";
              
              generateAiResponse(
                persona,
                `用户在 ${currentApp} 待太久了（超过30分钟），请用你的语气催他回来。`,
              ).then((aiResponse) => {
                setGlobalAlert({
                  title: mainPersona?.title || activeAi?.name || "特别关心",
                  content:
                    aiResponse.length > 30
                      ? Array.from(aiResponse).slice(0, 30).join("") + "..."
                      : aiResponse,
                  fullContent: aiResponse,
                  avatar:
                    activeAi?.avatar ||
                    "https://api.dicebear.com/7.x/bottts/svg?seed=ai",
                  appId: currentApp,
                });

                // Also send a chat message if there's a chat
                if (activeAi) {
                  const chat = chats.find(
                    (c) =>
                      c.type === "single" &&
                      c.participantIds.includes(activeAi.id),
                  );
                  if (chat) {
                    triggerAiResponse(
                      chat.id,
                      `[系统指令] 用户已经在 ${currentApp} 上花了超过 30 分钟了。作为特别关心角色，你应该提醒用户，或者直接强制关闭该应用。`,
                      true,
                      activeAi.id,
                      "过了一会儿...",
                    );
                  }
                }
              });
            }
          }
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [
    hasUsageAccess,
    currentApp,
    updateUsageTime,
    resetUsageTime,
    usageStats,
    contacts,
    chats,
    globalAlert,
    setGlobalAlert,
    worldbookCards,
    lastUsageNotifyTime,
    setLastUsageNotifyTime,
  ]);

  // AI Auto-unblock check
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      contacts.forEach((c) => {
        if (c.blockedByUser && c.blockExpiresAt && now > c.blockExpiresAt) {
          aiUnblockUser(c.id);
          // Optional: send a system message or notification
        }
      });
    }, 10000); // Check every 10s
    return () => clearInterval(interval);
  }, [contacts, aiUnblockUser]);

  // Handle return from external app
  useEffect(() => {
    const handleFocus = () => {
      if (isExternalAppOpen) {
        setExternalAppOpen(false);
      }
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [isExternalAppOpen, setExternalAppOpen]);

  const wallpaper = isLocked ? lockWallpaper : homeWallpaper;

  const getFontClass = () => {
    switch (fontFamily) {
      case "serif":
        return "font-serif";
      case "mono":
        return "font-mono";
      case "handwriting":
        return "font-handwriting";
      case "cute":
        return "font-cute";
      default:
        return "font-sans";
    }
  };

  return (
    <div
      className={`fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden flex flex-col bg-[#FFF5F7] w-full h-[100dvh] sm:w-[375px] sm:h-[667px] sm:rounded-[3rem] sm:border-[8px] sm:border-gray-900 sm:shadow-2xl ${getFontClass()}`}
    >
      <div
        className="absolute inset-0 -z-10 transition-[background,filter] duration-300 ease-in-out"
        style={{
          backgroundImage:
            isHydrated &&
            wallpaper !== "default" &&
            (wallpaper.includes("gradient") || wallpaper.includes("url"))
              ? wallpaper
              : "none",
          backgroundColor:
            isHydrated &&
            wallpaper !== "default" &&
            !wallpaper.includes("gradient") &&
            !wallpaper.includes("url")
              ? wallpaper
              : "#FFF5F7",
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: `blur(${wallpaperBlur * 20}px)`,
        }}
      />
      {isHydrated && (
        <>
          <StatusBar time={time} />

          <NotificationBanner />

          <div className="flex-1 relative overflow-hidden">
            {isLocked ? (
              <LockScreen time={time} />
            ) : (
              <>
                <HomeScreen time={time} />
                <AnimatePresence>
                  {currentApp && <AppContainer appId={currentApp} />}
                </AnimatePresence>
              </>
            )}
          </div>
        </>
      )}

      {/* Global Alert (System Notification Banner) */}
      <AnimatePresence>
        {globalAlert && (
          <motion.div
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 20, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            onClick={() => {
              if (globalAlert.fullContent) {
                // If it's a duration reminder, open chat
                openApp("chat");
                setGlobalAlert(null);
              }
            }}
            className={`absolute left-3 right-3 z-[100] bg-white/80 backdrop-blur-2xl rounded-[2rem] p-3 shadow-[0_20px_50px_rgba(0,0,0,0.1)] border border-white/40 flex items-center gap-3 ${globalAlert.fullContent ? "cursor-pointer active:scale-95 transition-transform" : ""}`}
            style={{ top: "env(safe-area-inset-top, 1rem)" }}
          >
            <div className="relative">
              <img
                src={globalAlert.avatar}
                className="w-11 h-11 rounded-2xl object-cover shadow-sm border border-white/50"
                alt="AI"
              />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <div className="text-[13px] font-bold text-gray-900 truncate">
                  {globalAlert.title}
                </div>
                <div className="text-[10px] text-gray-400 font-medium">
                  现在
                </div>
              </div>
              <div className="text-[12px] text-gray-600 truncate leading-tight mt-0.5">
                {globalAlert.content}
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (globalAlert.appId === "alarm") {
                  globalEventBus.publish(EVENTS.STOP_SOUND, "alarm_long");
                }
                setGlobalAlert(null);
              }}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100/50 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Permission Guide */}
      <AnimatePresence>
        {showPermissionGuide && (
          <div className="modal-overlay">
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="bg-white rounded-t-[3rem] p-8 w-full max-w-[375px] shadow-2xl absolute bottom-0"
            >
              <div className="w-16 h-1 bg-gray-100 rounded-full mx-auto mb-8" />

              <div className="relative w-32 h-32 mx-auto mb-8">
                <div className="absolute inset-0 bg-blue-50 rounded-full animate-pulse" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Shield className="text-blue-500 w-16 h-16" />
                </div>
                <motion.div
                  animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="absolute -top-2 -right-2 w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center"
                >
                  <div className="w-6 h-6 bg-pink-500 rounded-full" />
                </motion.div>
              </div>

              <h3 className="text-2xl font-bold text-gray-900 mb-4 text-center">
                开启实时守护
              </h3>
              <p className="text-sm text-gray-500 mb-8 leading-relaxed text-center px-4">
                为了让 AI 伙伴能实时守护你，请在接下来的设置中开启以下权限：
              </p>

              <div className="space-y-4 mb-10">
                {[
                  {
                    icon: "🚀",
                    title: "自启动",
                    desc: "允许应用在后台自动运行",
                  },
                  {
                    icon: "🪟",
                    title: "悬浮窗",
                    desc: "允许 AI 在其他应用上显示",
                  },
                  {
                    icon: "🔔",
                    title: "后台弹出",
                    desc: "确保你能及时收到重要提醒",
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl"
                  >
                    <span className="text-2xl">{item.icon}</span>
                    <div className="text-left">
                      <div className="font-bold text-gray-900 text-sm">
                        {item.title}
                      </div>
                      <div className="text-xs text-gray-400">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={() => {
                    setShowPermissionGuide(false);
                    setMockSettingsType("usage");
                    setShowSettingsMock(true);
                  }}
                  className="w-full py-4 bg-blue-500 text-white rounded-2xl font-bold shadow-lg shadow-blue-200 active:scale-95 transition-transform"
                >
                  立即去开启
                </button>
                <button
                  onClick={() => setShowPermissionGuide(false)}
                  className="w-full py-4 text-gray-400 font-medium"
                >
                  稍后再说
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Settings Mock */}
      <AnimatePresence>
        {showSettingsMock && (
          <div className="modal-overlay">
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              className="absolute inset-0 bg-gray-50 z-[200] flex flex-col"
            >
              <div className="p-6 pt-12 bg-white border-b border-gray-100 flex items-center gap-4">
                <button
                  onClick={() => setShowSettingsMock(false)}
                  className="p-2 -ml-2"
                >
                  <X size={24} className="text-gray-900" />
                </button>
                <h2 className="text-xl font-bold text-gray-900">
                  {mockSettingsType === "usage"
                    ? "使用情况访问权限"
                    : mockSettingsType === "battery"
                      ? "电池优化"
                      : "自启动管理"}
                </h2>
              </div>

              <div className="p-6 space-y-6">
                {mockSettingsType === "usage" ? (
                  <>
                    <div className="bg-white rounded-3xl p-6 shadow-sm flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-pink-500 rounded-2xl flex items-center justify-center text-white font-bold text-xl">
                          AI
                        </div>
                        <div>
                          <div className="font-bold text-gray-900">AI 助手</div>
                          <div className="text-xs text-gray-400">
                            允许访问使用情况
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setUsageAccess(true);
                          // After usage, guide to battery optimization (simulating custom system adaptation)
                          setTimeout(() => {
                            setMockSettingsType("battery");
                          }, 500);
                        }}
                        className={`w-12 h-6 rounded-full transition-colors relative ${hasUsageAccess ? "bg-green-500" : "bg-gray-200"}`}
                      >
                        <div
                          className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${hasUsageAccess ? "translate-x-6" : ""}`}
                        />
                      </button>
                    </div>
                    <p className="text-xs text-gray-400 px-4 leading-relaxed">
                      开启此权限后，AI
                      助手将能够查看你正在使用的应用以及使用频率。这仅用于提供健康提醒功能。
                    </p>
                  </>
                ) : mockSettingsType === "battery" ? (
                  <>
                    <div className="bg-white rounded-3xl p-6 shadow-sm">
                      <div className="font-bold text-gray-900 mb-4">
                        电池优化设置
                      </div>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 bg-blue-50 rounded-xl border border-blue-100">
                          <div className="text-sm font-medium text-blue-700">
                            不优化 (推荐)
                          </div>
                          <div className="w-5 h-5 rounded-full border-4 border-blue-500 bg-white" />
                        </div>
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                          <div className="text-sm font-medium text-gray-500">
                            优化 (可能导致后台被杀)
                          </div>
                          <div className="w-5 h-5 rounded-full border-2 border-gray-300" />
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => setMockSettingsType("autostart")}
                      className="w-full py-4 bg-gray-900 text-white rounded-2xl font-bold active:scale-95 transition-transform"
                    >
                      下一步：自启动设置
                    </button>
                  </>
                ) : (
                  <>
                    <div className="bg-white rounded-3xl p-6 shadow-sm">
                      <div className="flex items-center justify-between mb-6">
                        <div className="font-bold text-gray-900">
                          允许应用自启动
                        </div>
                        <div className="w-12 h-6 bg-green-500 rounded-full relative">
                          <div className="absolute top-1 right-1 w-4 h-4 bg-white rounded-full" />
                        </div>
                      </div>
                      <div className="text-xs text-gray-400 leading-relaxed">
                        在 MIUI/华为/OPPO 等系统中，开启自启动是保证 AI
                        助手后台稳定运行的关键。
                      </div>
                    </div>
                    <button
                      onClick={() => setShowSettingsMock(false)}
                      className="w-full py-4 bg-green-500 text-white rounded-2xl font-bold active:scale-95 transition-transform"
                    >
                      完成设置
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
