import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Note {
  id: string;
  title: string;
  content: string;
  date: number; // Use timestamp for easier serialization
}

interface MemoState {
  notes: Note[];
  addNote: (note: Omit<Note, 'id' | 'date'>) => void;
  updateNote: (id: string, updates: Partial<Note>) => void;
  deleteNote: (id: string) => void;
}

export const useMemoStore = create<MemoState>()(
  persist(
    (set) => ({
      notes: [],
      addNote: (note) => set((state) => ({
        notes: [{ ...note, id: Date.now().toString(), date: Date.now() }, ...state.notes]
      })),
      updateNote: (id, updates) => set((state) => ({
        notes: state.notes.map((n) => (n.id === id ? { ...n, ...updates, date: Date.now() } : n))
      })),
      deleteNote: (id) => set((state) => ({
        notes: state.notes.filter((n) => n.id !== id)
      })),
    }),
    {
      name: 'memo-storage',
    }
  )
);
