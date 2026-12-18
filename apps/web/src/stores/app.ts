import { create } from 'zustand';
import { persist } from 'zustand/middleware';
export const useApp = create<{
  workspaceId: string;
  setWorkspace: (id: string) => void;
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  timezone: string;
  setTimezone: (value: string) => void;
}>()(
  persist(
    (set) => ({
      workspaceId: '',
      setWorkspace: (workspaceId) => set({ workspaceId }),
      theme: 'system',
      setTheme: (theme) => set({ theme }),
      timezone: 'UTC',
      setTimezone: (timezone) => set({ timezone }),
    }),
    { name: 'scalelink-preferences' },
  ),
);
