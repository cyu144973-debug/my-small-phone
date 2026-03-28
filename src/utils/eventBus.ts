type EventCallback = (data?: any) => void;

class EventBus {
  private events: Record<string, EventCallback[]> = {};

  subscribe(event: string, callback: EventCallback) {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(callback);
    return () => this.unsubscribe(event, callback);
  }

  unsubscribe(event: string, callback: EventCallback) {
    if (!this.events[event]) return;
    this.events[event] = this.events[event].filter(cb => cb !== callback);
  }

  publish(event: string, data?: any) {
    if (!this.events[event]) return;
    this.events[event].forEach(callback => callback(data));
  }
}

export const globalEventBus = new EventBus();

export const EVENTS = {
  NEW_MESSAGE: 'NEW_MESSAGE',
  MOMENT_POSTED: 'MOMENT_POSTED',
  PAYMENT_RECEIVED: 'PAYMENT_RECEIVED',
  READ_STATUS_UPDATED: 'READ_STATUS_UPDATED',
  CHECK_FOR_GHOSTING: 'CHECK_FOR_GHOSTING',
  CONTACT_UPDATED: 'CONTACT_UPDATED',
  PAYMENT_SENT: 'PAYMENT_SENT',
  
  // Sound Events
  PLAY_SOUND: 'PLAY_SOUND',
  STOP_SOUND: 'STOP_SOUND',
  APP_OPENED: 'APP_OPENED',
  UI_CLICK: 'UI_CLICK',
  GAME_EVENT: 'GAME_EVENT',
  SHOW_PERMISSION_GUIDE: 'SHOW_PERMISSION_GUIDE',
};
