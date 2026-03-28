export const requestNotificationPermission = async () => {
  if ('Notification' in window) {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }
  return false;
};

export const showNotification = async (title: string, body: string, id: number = 1) => {
  const finalTitle = title || "小鱼的AI伙伴";
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(finalTitle, { body });
  }
};
