# Terminal Font Settings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add terminal font family selection and font size adjustment to the Settings Drawer.

**Architecture:** Extend the existing Zustand settings store with `terminalFont` and `terminalFontSize`, persist via SQLite key-value, and apply reactively to xterm.js `term.options` without terminal rebuild.

**Tech Stack:** React 19, Zustand, Ant Design 6, xterm.js, Tauri invoke (no backend changes)

---

## File Map

| File | Responsibility |
|------|---------------|
| `src/features/terminal/config.ts` | Add `MONOSPACE_FONTS` constant list |
| `src/features/settings/store.ts` | Add `terminalFont`, `terminalFontSize`, actions, load |
| `src/features/terminal/hooks/useTerminalInstance.ts` | Read font/size from store, apply to Terminal, reactive update |
| `src/App.tsx` | Add Terminal settings section in Drawer |

---

### Task 1: Add MONOSPACE_FONTS constant

**Files:**
- Modify: `src/features/terminal/config.ts`

- [ ] **Step 1: Add the font list constant**

Add `MONOSPACE_FONTS` below the existing `TERMINAL_CONFIG`:

```typescript
import type { ITerminalOptions } from '@xterm/xterm';

/** xterm.js 共享终端配置 */
export const TERMINAL_CONFIG: ITerminalOptions = {
  fontSize: 14,
  fontFamily: '"Cascadia Code", "Fira Code", "JetBrains Mono", Consolas, monospace',
  cursorBlink: true,
  scrollback: 10000,
  convertEol: true,
};

/** 预置等宽字体列表 */
export const MONOSPACE_FONTS = [
  'Cascadia Code',
  'Fira Code',
  'JetBrains Mono',
  'Source Code Pro',
  'Consolas',
  'Monaco',
  'Menlo',
  'Ubuntu Mono',
  'DejaVu Sans Mono',
  'Liberation Mono',
];
```

- [ ] **Step 2: Verify build passes**

Run: `cd D:/Code/CodePilot && npx tsc -b`
Expected: no output (success)

- [ ] **Step 3: Commit**

```bash
git add src/features/terminal/config.ts
git commit -m "feat: add MONOSPACE_FONTS constant"
```

---

### Task 2: Extend settings store

**Files:**
- Modify: `src/features/settings/store.ts`

- [ ] **Step 1: Add state fields and actions**

In the `SettingsState` interface, add:

```typescript
terminalFont: string;
terminalFontSize: number;
setTerminalFont: (font: string) => Promise<void>;
setTerminalFontSize: (size: number) => Promise<void>;
```

In the `create` call, add defaults:

```typescript
terminalFont: 'Cascadia Code',
terminalFontSize: 14,
```

Add actions after `setDefaultShell`:

```typescript
setTerminalFont: async (font: string) => {
  await invoke('config_set', { key: 'terminal_font', value: font });
  set({ terminalFont: font });
},

setTerminalFontSize: async (size: number) => {
  await invoke('config_set', { key: 'terminal_font_size', value: String(size) });
  set({ terminalFontSize: size });
},
```

In `loadSettings`, add after `defaultShell` line:

```typescript
const terminalFont = allSettings.terminal_font || 'Cascadia Code';
const terminalFontSize = parseInt(allSettings.terminal_font_size, 10) || 14;
```

And include in the `set(...)` call:

```typescript
set({ theme, closeBehavior, defaultShell, terminalFont, terminalFontSize });
```

The complete file after edits:

```typescript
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
```

- [ ] **Step 2: Verify build passes**

Run: `cd D:/Code/CodePilot && npx tsc -b`
Expected: no output (success)

- [ ] **Step 3: Commit**

```bash
git add src/features/settings/store.ts
git commit -m "feat: add terminalFont/terminalFontSize to settings store"
```

---

### Task 3: Apply font settings in terminal instance

**Files:**
- Modify: `src/features/terminal/hooks/useTerminalInstance.ts`

- [ ] **Step 1: Import settings store and read font/size**

Add import:

```typescript
import { useSettingsStore } from '../../settings/store';
```

Inside the hook, before the `useEffect`, read the store values:

```typescript
const terminalFont = useSettingsStore((s) => s.terminalFont);
const terminalFontSize = useSettingsStore((s) => s.terminalFontSize);
```

In the `new Terminal(...)` call, add `fontFamily` and `fontSize` overrides:

```typescript
const term = new Terminal({
  ...TERMINAL_CONFIG,
  theme: terminalTheme,
  fontFamily: terminalFont,
  fontSize: terminalFontSize,
});
```

Add `terminalFont` and `terminalFontSize` to the `useEffect` dependency array.

Add a new reactive `useEffect` after the theme one (before the return):

```typescript
// 字体变更时同步更新（不重建 terminal）
useEffect(() => {
  if (termRef.current) {
    termRef.current.options.fontFamily = terminalFont;
  }
}, [terminalFont]);

useEffect(() => {
  if (termRef.current) {
    termRef.current.options.fontSize = terminalFontSize;
  }
}, [terminalFontSize]);
```

The complete file after edits:

```typescript
import { useRef, useEffect } from 'react';
import type { RefObject } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import { SerializeAddon } from '@xterm/addon-serialize';
import { useTerminalTheme } from './useTerminalTheme';
import { useSettingsStore } from '../../settings/store';
import { TERMINAL_CONFIG } from '../config';

interface TerminalInstanceResult {
  termRef: RefObject<Terminal | null>;
  fitAddonRef: RefObject<FitAddon | null>;
  serializeAddonRef: RefObject<SerializeAddon | null>;
}

export function useTerminalInstance(
  containerRef: RefObject<HTMLDivElement | null>,
  activeSessionId: string | null,
): TerminalInstanceResult {
  const termRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const serializeAddonRef = useRef<SerializeAddon | null>(null);
  const terminalTheme = useTerminalTheme();
  const terminalFont = useSettingsStore((s) => s.terminalFont);
  const terminalFontSize = useSettingsStore((s) => s.terminalFontSize);

  useEffect(() => {
    if (!activeSessionId) return;

    const el = containerRef.current;
    if (!el) return;

    let disposed = false;

    const term = new Terminal({
      ...TERMINAL_CONFIG,
      theme: terminalTheme,
      fontFamily: terminalFont,
      fontSize: terminalFontSize,
    });
    const fitAddon = new FitAddon();
    const serializeAddon = new SerializeAddon();

    term.loadAddon(fitAddon);
    term.loadAddon(new WebLinksAddon());
    term.loadAddon(serializeAddon);
    term.open(el);
    fitAddon.fit();

    if (disposed) {
      term.dispose();
      return;
    }

    termRef.current = term;
    fitAddonRef.current = fitAddon;
    serializeAddonRef.current = serializeAddon;

    return () => {
      disposed = true;
      termRef.current = null;
      fitAddonRef.current = null;
      serializeAddonRef.current = null;
      try {
        term.dispose();
      } catch {
        /* 忽略 */
      }
    };
  }, [activeSessionId, containerRef, terminalTheme, terminalFont, terminalFontSize]);

  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.theme = terminalTheme;
    }
  }, [terminalTheme]);

  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.fontFamily = terminalFont;
    }
  }, [terminalFont]);

  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.fontSize = terminalFontSize;
    }
  }, [terminalFontSize]);

  return { termRef, fitAddonRef, serializeAddonRef };
}
```

- [ ] **Step 2: Verify build passes**

Run: `cd D:/Code/CodePilot && npx tsc -b`
Expected: no output (success)

- [ ] **Step 3: Commit**

```bash
git add src/features/terminal/hooks/useTerminalInstance.ts
git commit -m "feat: apply terminal font/size reactively from settings store"
```

---

### Task 4: Add Terminal settings section to Drawer

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Add imports**

Add `Slider` and `InputNumber` to the Ant Design imports:

```typescript
import { Drawer, Typography, Select, Input, Slider, InputNumber } from 'antd';
```

Add `MONOSPACE_FONTS` import:

```typescript
import { MONOSPACE_FONTS } from './features/terminal/config';
```

- [ ] **Step 2: Add store selectors**

Add after the existing `setDefaultShell` selector:

```typescript
const terminalFont = useSettingsStore((s) => s.terminalFont);
const terminalFontSize = useSettingsStore((s) => s.terminalFontSize);
const setTerminalFont = useSettingsStore((s) => s.setTerminalFont);
const setTerminalFontSize = useSettingsStore((s) => s.setTerminalFontSize);
```

- [ ] **Step 3: Add Terminal section in Drawer JSX**

Add after the "默认 Shell" `<div>` block and before `<DataManager />`:

```tsx
<div>
  <Typography.Text type="secondary" className="text-xs block mb-2">
    终端字体
  </Typography.Text>
  <Select
    value={terminalFont}
    onChange={setTerminalFont}
    options={MONOSPACE_FONTS.map((f) => ({
      value: f,
      label: f,
    }))}
    className="w-full"
    size="small"
    optionLabelProp="label"
    popupMatchSelectWidth={false}
  />
</div>
<div>
  <Typography.Text type="secondary" className="text-xs block mb-2">
    终端字号
  </Typography.Text>
  <div className="flex items-center gap-3">
    <Slider
      min={10}
      max={24}
      step={1}
      value={terminalFontSize}
      onChange={setTerminalFontSize}
      className="flex-1"
    />
    <InputNumber
      min={10}
      max={24}
      value={terminalFontSize}
      onChange={(v) => v !== null && setTerminalFontSize(v)}
      size="small"
      className="!w-16"
    />
  </div>
</div>
```

- [ ] **Step 4: Verify build passes**

Run: `cd D:/Code/CodePilot && npx tsc -b`
Expected: no output (success)

- [ ] **Step 5: Verify lint passes**

Run: `cd D:/Code/CodePilot && npm run lint`
Expected: no errors

- [ ] **Step 6: Commit**

```bash
git add src/App.tsx
git commit -m "feat: add terminal font and size settings to Drawer UI"
```

---

### Task 5: Final verification

- [ ] **Step 1: Run full build**

Run: `cd D:/Code/CodePilot && npm run build`
Expected: successful build

- [ ] **Step 2: Run lint and format check**

Run: `cd D:/Code/CodePilot && npm run lint && npm run format:check`
Expected: both pass clean

- [ ] **Step 3: Run frontend tests**

Run: `cd D:/Code/CodePilot && npm run test`
Expected: all tests pass
