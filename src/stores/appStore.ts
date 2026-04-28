import { create } from 'zustand';

interface AppState {
  activeSessionId: string | null;
  sidebarCollapsed: boolean;
  setActiveSession: (id: string | null) => void;
  toggleSidebar: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  activeSessionId: null,
  sidebarCollapsed: false,
  setActiveSession: (id) => set({ activeSessionId: id }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
}));
