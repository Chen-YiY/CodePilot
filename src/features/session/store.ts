import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';

export interface Session {
  id: string;
  title: string;
  project_path: string | null;
  color: string | null;
  is_favorite: boolean;
  cli_args: string | null;
  shell: string | null;
  pty_id: string | null;
  created_at: string;
  updated_at: string;
}

interface SessionState {
  sessions: Session[];
  loading: boolean;
  fetchSessions: () => Promise<void>;
  createSession: (title: string, projectPath?: string, cliArgs?: string, shell?: string) => Promise<Session>;
  updateSession: (id: string, updates: Partial<Pick<Session, 'title' | 'color' | 'is_favorite' | 'cli_args' | 'shell'>>) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  sessions: [],
  loading: false,

  fetchSessions: async () => {
    set({ loading: true });
    const sessions = await invoke<Session[]>('session_list');
    set({ sessions, loading: false });
  },

  createSession: async (title, projectPath, cliArgs, shell) => {
    const session = await invoke<Session>('session_create', {
      input: { title, project_path: projectPath || null, cli_args: cliArgs || null, shell: shell || null },
    });
    set((s) => ({ sessions: [session, ...s.sessions] }));
    return session;
  },

  updateSession: async (id, updates) => {
    await invoke('session_update', { id, input: updates });
    await get().fetchSessions();
  },

  deleteSession: async (id) => {
    await invoke('session_delete', { id });
    set((s) => ({ sessions: s.sessions.filter((sess) => sess.id !== id) }));
  },
}));
