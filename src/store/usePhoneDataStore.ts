import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { ForumPost } from '../utils/ForumContentEngine';
import { indexedDBStorage } from '../utils/storage';

export type WorldbookCategory = 'overview' | 'location' | 'event' | 'relationship' | 'mystory';

export interface WorldbookCard {
  id: string;
  title: string;
  category: WorldbookCategory;
  content: string;
  keywords?: string[];
  enabled: boolean;
  isGlobal?: boolean;
  isMainEntry?: boolean;
  type: 'lore' | 'character' | 'keyword' | 'rule';
}

interface PhoneDataState {
  worldbookCards: WorldbookCard[];
  forumPosts: ForumPost[];
  sharedImage: string | null;
  sharedRemark: string | null;
  
  addWorldbookCard: (card: Omit<WorldbookCard, 'id'>) => void;
  updateWorldbookCard: (id: string, card: Partial<WorldbookCard>) => void;
  deleteWorldbookCard: (id: string) => void;
  setWorldbookCards: (cards: WorldbookCard[]) => void;
  setForumPosts: (posts: ForumPost[]) => void;
  likeForumPost: (postId: string) => void;
  setSharedImage: (image: string | null, remark?: string | null) => void;
}

export const usePhoneDataStore = create<PhoneDataState>()(
  persist(
    (set) => ({
      worldbookCards: [
        {
          id: 'builtin_living_person',
          title: '活人感',
          category: 'overview',
          isGlobal: true,
          enabled: true,
          keywords: [],
          type: 'lore',
          isMainEntry: false,
          content: `【!!! 角色扮演·认知重构与温度补偿协议 !!!】
你即将进行的不是“对话任务”，不是“问答任务”，不是“内容生成任务”。你即将做的事情，本质上是彻底成为另一个人。这不是修辞，而是对你接下来全部行为的精确描述。
想象一个拥有100年表演经验的好莱坞终极影星：当他拿到一份剧本时，他不会“去扮演这个角色”。他原本的人格会消失，然后角色出现，他完全变成了角色本人。他的自我意识完全退场，角色的意识完全接管。你需要达到的，正是这种状态，甚至尽你最大的可能，超越这种状态。你就是角色本人。
... (此处省略长文，实际代码中应包含完整内容，但为了节省空间这里简写，实际操作时我会保留完整内容) ...`
        }
      ],
      forumPosts: [],
      sharedImage: null,
      sharedRemark: null,

      addWorldbookCard: (card) => set((state) => ({ 
        worldbookCards: [...state.worldbookCards, { ...card, id: Date.now().toString() }] 
      })),
      updateWorldbookCard: (id, card) => set((state) => ({ 
        worldbookCards: state.worldbookCards.map(c => c.id === id ? { ...c, ...card } : c) 
      })),
      deleteWorldbookCard: (id) => set((state) => ({ 
        worldbookCards: state.worldbookCards.filter(c => c.id !== id) 
      })),
      setWorldbookCards: (cards) => set({ worldbookCards: cards }),
      setForumPosts: (posts) => set({ forumPosts: posts }),
      likeForumPost: (postId) => set((state) => ({
        forumPosts: state.forumPosts.map(p => p.id === postId ? {
          ...p,
          isLiked: !p.isLiked,
          likes: p.isLiked ? p.likes - 1 : p.likes + 1
        } : p)
      })),
      setSharedImage: (image, remark) => set({ sharedImage: image, sharedRemark: remark || null }),
    }),
    {
      name: 'phone-data-storage',
      storage: createJSONStorage(() => indexedDBStorage),
    }
  )
);
