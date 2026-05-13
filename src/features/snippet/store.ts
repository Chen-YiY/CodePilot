import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';
import { message } from 'antd';

export interface Snippet {
  id: string;
  title: string;
  content: string;
  category: string | null;
  created_at: string;
  updated_at: string;
}

interface SnippetState {
  snippets: Snippet[];
  loading: boolean;
  fetchSnippets: () => Promise<void>;
  createSnippet: (title: string, content: string, category?: string) => Promise<Snippet>;
  updateSnippet: (
    id: string,
    updates: Partial<Pick<Snippet, 'title' | 'content' | 'category'>>,
  ) => Promise<void>;
  deleteSnippet: (id: string) => Promise<void>;
}

export const useSnippetStore = create<SnippetState>((set, get) => ({
  snippets: [],
  loading: false,

  fetchSnippets: async () => {
    set({ loading: true });
    const snippets = await invoke<Snippet[]>('snippet_list');
    set({ snippets, loading: false });
  },

  createSnippet: async (title, content, category) => {
    try {
      const snippet = await invoke<Snippet>('snippet_create', {
        input: { title, content, category: category || null },
      });
      set((s) => ({ snippets: [snippet, ...s.snippets] }));
      message.success('片段已创建');
      return snippet;
    } catch (e) {
      message.error('创建片段失败');
      throw e;
    }
  },

  updateSnippet: async (id, updates) => {
    try {
      await invoke('snippet_update', { id, input: updates });
      await get().fetchSnippets();
    } catch (e) {
      message.error('更新片段失败');
      throw e;
    }
  },

  deleteSnippet: async (id) => {
    try {
      await invoke('snippet_delete', { id });
      set((s) => ({ snippets: s.snippets.filter((sn) => sn.id !== id) }));
      message.success('片段已删除');
    } catch (e) {
      message.error('删除片段失败');
      throw e;
    }
  },
}));
