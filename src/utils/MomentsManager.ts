import { useChatStore, Contact } from '../store/useChatStore';
import { generateAiMomentContent, triggerAiResponse } from './chatAi';
import { globalEventBus, EVENTS } from './eventBus';

class MomentsManager {
  private syncKey = 'moments_last_sync';
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private isInitialized = false;
  private lastMomentContent: string | null = null;

  async init() {
    if (this.isInitialized) return;
    this.isInitialized = true;

    const lastSync = parseInt(localStorage.getItem(this.syncKey) || Date.now().toString());
    const now = Date.now();
    
    // 执行离线补偿
    await this.performCatchup(lastSync, now);
    
    // 启动在线心跳 (10分钟一次)
    this.startHeartbeat();

    // 订阅朋友圈发布事件
    globalEventBus.subscribe(EVENTS.MOMENT_POSTED, (data) => {
      if (data?.authorId === 'user') {
        this.handleUserMomentPosted(data.moment);
      }
    });
  }

  private async performCatchup(lastSync: number, now: number) {
    const hoursPassed = (now - lastSync) / (1000 * 60 * 60);
    if (hoursPassed < 1) return; // 小于1小时不补偿

    const { contacts, moments } = useChatStore.getState();
    let missedMoments: any[] = [];
    
    const currentLastContent = moments.length > 0 ? moments[0].content : null;

    for (const contact of contacts) {
      const probability = this.getPostingProbability(contact);
      const expectedMoments = Math.floor(hoursPassed * probability);
      
      for (let i = 0; i < Math.min(expectedMoments, 3); i++) {
        const content = await generateAiMomentContent(contact);
        
        // Deduplication
        if (content === currentLastContent || content === this.lastMomentContent) continue;
        
        const timestamp = lastSync + Math.random() * (now - lastSync);
        missedMoments.push({ authorId: contact.id, content, timestamp });
        this.lastMomentContent = content;
        await new Promise(resolve => setTimeout(resolve, 1000)); // API 节流
      }
    }

    missedMoments = missedMoments.sort((a, b) => a.timestamp - b.timestamp).slice(-5);

    for (const m of missedMoments) {
      useChatStore.getState().addMoment(m.authorId, m.content, undefined, m.timestamp);
    }

    localStorage.setItem(this.syncKey, now.toString());
  }

  private startHeartbeat() {
    this.heartbeatInterval = setInterval(async () => {
      const { contacts, moments } = useChatStore.getState();
      const currentLastContent = moments.length > 0 ? moments[0].content : null;

      for (const contact of contacts) {
        if (Math.random() < this.getPostingProbability(contact) / 6) {
          const content = await generateAiMomentContent(contact);
          
          // Deduplication
          if (content === currentLastContent || content === this.lastMomentContent) continue;
          
          useChatStore.getState().addMoment(contact.id, content);
          this.lastMomentContent = content;
        }
      }
    }, 10 * 60 * 1000);
  }

  private async handleUserMomentPosted(moment: any) {
    const { contacts } = useChatStore.getState();
    const specialCareContacts = contacts.filter(c => c.isSpecialCare);
    
    for (const contact of specialCareContacts) {
      // 触发 AI 私聊反应
      await triggerAiResponse(
        useChatStore.getState().chats.find(c => c.participantIds.includes(contact.id))?.id || '',
        `用户刚刚发了一条朋友圈: ${moment.content}`,
        true,
        contact.id
      );
    }
  }

  private getPostingProbability(contact: Contact): number {
    if (contact.persona.includes('活跃')) return 0.2;
    return 0.05;
  }
}

export const momentsManager = new MomentsManager();
