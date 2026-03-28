import localforage from 'localforage';
import { StateStorage } from 'zustand/middleware';

// Configure localforage
localforage.config({
  name: 'phone-os',
  storeName: 'app_data'
});

export const paintingsStorage = localforage.createInstance({
  name: 'phone-os',
  storeName: 'paintings'
});

export const indexedDBStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    return await localforage.getItem(name);
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await localforage.setItem(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    await localforage.removeItem(name);
  },
};
