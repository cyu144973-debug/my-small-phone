export const setApiKey = async (apiKey: string) => {
  console.log('API key set successfully (Web mock)');
};

export const resetUsageTimer = async () => {
  console.log('Usage timer reset successfully (Web mock)');
};

export const addChatNotificationListener = (callback: (chatId: string) => void) => {
  return null;
};

export const addAiMessageListener = (callback: (message: string) => void) => {
  return null;
};
