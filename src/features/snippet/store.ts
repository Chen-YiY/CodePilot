import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';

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
  fetchSnippets: () => Promise<void>;
  createSnippet: (title: string, content: string, category?: string) => Promise<Snippet>;
  updateSnippet: (id: string, updates: Partial<Pick<Snippet, 'title' | 'content' | 'category'>>) => Promise<void>;
  deleteSnippet: (id: string) => Promise<void>;
}

export const useSnippetStore = create<SnippetState>((set, get) => ({
  snippets: [],

  fetchSnippets: async () => {
    const snippets = await invoke<Snippet[]>('snippet_list');
    set({ snippets });
  },

  createSnippet: async (title, content, category) => {
    const snippet = await invoke<Snippet>('snippet_create', { input: { title, content, category: category || null } });
    set((s) => ({ snippets: [snippet, ...s.snippets] }));
    return snippet;
  },

  updateSnippet: async (id, updates) => {
    await invoke('snippet_update', { id, input: updates });
    await get().fetchSnippets();
  },

  deleteSnippet: async (id) => {
    await invoke('snippet_delete', { id });
    set((s) => ({ snippets: s.snippets.filter((sn) => sn.id !== id) }));
  },
}));
