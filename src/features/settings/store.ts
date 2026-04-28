import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';

type ThemeMode = 'system' | 'light' | 'dark';

interface SettingsState {
  theme: ThemeMode;
  closeBehavior: 'minimize_to_tray' | 'exit' | 'ask';
  setTheme: (theme: ThemeMode) => Promise<void>;
  loadSettings: () => Promise<void>;
}

function getSystemTheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(mode: ThemeMode) {
  const effective = mode === 'system' ? getSystemTheme() : mode;
  document.documentElement.classList.toggle('dark', effective === 'dark');
}

export const useSettingsStore = create<SettingsState>((set) => ({
  theme: 'system',
  closeBehavior: 'minimize_to_tray',

  setTheme: async (theme: ThemeMode) => {
    applyTheme(theme);
    await invoke('config_set', { key: 'theme', value: theme });
    set({ theme });
  },

  loadSettings: async () => {
    const allSettings = await invoke<Record<string, string>>('config_get_all');
    const theme = (allSettings.theme as ThemeMode) || 'system';
    const closeBehavior = (allSettings.close_behavior as SettingsState['closeBehavior']) || 'minimize_to_tray';
    applyTheme(theme);
    set({ theme, closeBehavior });
  },
}));

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  const current = useSettingsStore.getState().theme;
  if (current === 'system') {
    applyTheme('system');
  }
});
