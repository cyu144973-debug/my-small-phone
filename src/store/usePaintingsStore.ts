import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { paintingsStorage } from '../utils/storage';
import { StateStorage } from 'zustand/middleware';

export interface Painting {
  id: string;
  timestamp: number;
  imageData: string; // Base64
  chatId?: string; // Optional: which character this was for
}

interface PaintingsState {
  paintings: Painting[];
  addPainting: (painting: Painting) => void;
  removePainting: (id: string) => void;
}

const paintingsIDBStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    return await paintingsStorage.getItem(name);
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await paintingsStorage.setItem(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    await paintingsStorage.removeItem(name);
  },
};

export const usePaintingsStore = create<PaintingsState>()(
  persist(
    (set) => ({
      paintings: [],
      addPainting: (painting) => set((state) => ({ 
        paintings: [painting, ...state.paintings] 
      })),
      removePainting: (id) => set((state) => ({ 
        paintings: state.paintings.filter(p => p.id !== id) 
      })),
    }),
    {
      name: 'paintings-storage',
      storage: createJSONStorage(() => paintingsIDBStorage),
    }
  )
);
