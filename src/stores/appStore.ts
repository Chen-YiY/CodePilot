import { create } from 'zustand';

interface AppState {
  activeSessionId: string | null;
  sidebarCollapsed: boolean;
  openTabIds: string[];
  setActiveSession: (id: string | null) => void;
  openTab: (id: string) => void;
  closeTab: (id: string) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  activeSessionId: null,
  sidebarCollapsed: false,
  openTabIds: [],

  setActiveSession: (id) => set({ activeSessionId: id }),

  openTab: (id) => {
    const { openTabIds } = get();
    if (!openTabIds.includes(id)) {
      set({ openTabIds: [...openTabIds, id], activeSessionId: id });
    } else {
      set({ activeSessionId: id });
    }
  },

  closeTab: (id) => {
    const { openTabIds, activeSessionId } = get();
    const next = openTabIds.filter((t) => t !== id);
    let nextActive = activeSessionId;
    if (activeSessionId === id) {
      const idx = openTabIds.indexOf(id);
      nextActive = next[Math.min(idx, next.length - 1)] ?? null;
    }
    set({ openTabIds: next, activeSessionId: nextActive });
  },

  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
}));
