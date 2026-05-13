import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';

type ThemeMode = 'system' | 'light' | 'dark';

interface SettingsState {
  theme: ThemeMode;
  closeBehavior: 'minimize_to_tray' | 'exit' | 'ask';
  defaultShell: string;
  terminalFont: string;
  terminalFontSize: number;
  setTheme: (theme: ThemeMode) => Promise<void>;
  setCloseBehavior: (behavior: 'minimize_to_tray' | 'exit' | 'ask') => Promise<void>;
  setDefaultShell: (shell: string) => Promise<void>;
  setTerminalFont: (font: string) => Promise<void>;
  setTerminalFontSize: (size: number) => Promise<void>;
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
  defaultShell: '',
  terminalFont: 'Cascadia Code',
  terminalFontSize: 14,

  setTheme: async (theme: ThemeMode) => {
    applyTheme(theme);
    await invoke('config_set', { key: 'theme', value: theme });
    set({ theme });
  },

  setCloseBehavior: async (behavior) => {
    await invoke('config_set', { key: 'close_behavior', value: behavior });
    set({ closeBehavior: behavior });
  },

  setDefaultShell: async (shell) => {
    await invoke('config_set', { key: 'default_shell', value: shell });
    set({ defaultShell: shell });
  },

  setTerminalFont: async (font: string) => {
    await invoke('config_set', { key: 'terminal_font', value: font });
    set({ terminalFont: font });
  },

  setTerminalFontSize: async (size: number) => {
    await invoke('config_set', { key: 'terminal_font_size', value: String(size) });
    set({ terminalFontSize: size });
  },

  loadSettings: async () => {
    const allSettings = await invoke<Record<string, string>>('config_get_all');
    const theme = (allSettings.theme as ThemeMode) || 'system';
    const closeBehavior =
      (allSettings.close_behavior as SettingsState['closeBehavior']) || 'minimize_to_tray';
    const defaultShell = allSettings.default_shell || '';
    const terminalFont = allSettings.terminal_font || 'Cascadia Code';
    const terminalFontSize = parseInt(allSettings.terminal_font_size, 10) || 14;
    applyTheme(theme);
    set({ theme, closeBehavior, defaultShell, terminalFont, terminalFontSize });
  },
}));

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  const current = useSettingsStore.getState().theme;
  if (current === 'system') {
    applyTheme('system');
  }
});
