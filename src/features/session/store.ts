import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';
import { message } from 'antd';

export interface Session {
  id: string;
  title: string;
  project_path: string | null;
  color: string | null;
  is_favorite: boolean;
  cli_args: string | null;
  shell: string | null;
  pty_id: string | null;
  terminal_buffer: string | null;
  created_at: string;
  updated_at: string;
}

interface SessionState {
  sessions: Session[];
  loading: boolean;
  fetchSessions: () => Promise<void>;
  createSession: (
    title: string,
    projectPath?: string,
    cliArgs?: string,
    shell?: string,
  ) => Promise<Session>;
  updateSession: (
    id: string,
    updates: Partial<
      Pick<
        Session,
        'title' | 'color' | 'is_favorite' | 'cli_args' | 'shell' | 'pty_id' | 'terminal_buffer'
      >
    >,
  ) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  reorderSessions: (activeId: string, overId: string) => void;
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
    try {
      const session = await invoke<Session>('session_create', {
        input: {
          title,
          project_path: projectPath || null,
          cli_args: cliArgs || null,
          shell: shell || null,
        },
      });
      set((s) => ({ sessions: [session, ...s.sessions] }));
      message.success('会话已创建');
      return session;
    } catch (e) {
      message.error('创建会话失败');
      throw e;
    }
  },

  updateSession: async (id, updates) => {
    try {
      await invoke('session_update', { id, input: updates });
      await get().fetchSessions();
    } catch (e) {
      message.error('更新会话失败');
      throw e;
    }
  },

  deleteSession: async (id) => {
    try {
      await invoke('session_delete', { id });
      set((s) => ({ sessions: s.sessions.filter((sess) => sess.id !== id) }));
      message.success('会话已删除');
    } catch (e) {
      message.error('删除会话失败');
      throw e;
    }
  },

  reorderSessions: (activeId, overId) => {
    set((s) => {
      const oldIndex = s.sessions.findIndex((sess) => sess.id === activeId);
      const newIndex = s.sessions.findIndex((sess) => sess.id === overId);
      if (oldIndex === -1 || newIndex === -1) return s;
      const next = [...s.sessions];
      const [moved] = next.splice(oldIndex, 1);
      next.splice(newIndex, 0, moved);
      return { sessions: next };
    });
  },
}));
