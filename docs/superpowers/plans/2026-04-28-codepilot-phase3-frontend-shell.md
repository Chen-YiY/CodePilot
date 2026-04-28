# CodePilot Phase 3: Frontend Shell — Layout, Theme, Sidebar, Tray

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build the frontend application shell — main layout with resizable sidebar, theme system (dark/light/system), system tray integration, and window close behavior.

**Design Spec:** `docs/superpowers/specs/2026-04-27-codepilot-design.md` sections 5-6

---

### Task 13: Theme System (Zustand Store + ConfigProvider)

**Files:**
- Create: `src/features/settings/store.ts`
- Create: `src/features/settings/components/ThemeSwitcher.tsx`
- Modify: `src/main.tsx`

- [ ] **Step 1: Write the settings/theme Zustand store**

Write `src/features/settings/store.ts`:
```typescript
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

// Listen for system theme changes
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  const current = useSettingsStore.getState().theme;
  if (current === 'system') {
    applyTheme('system');
  }
});
```

- [ ] **Step 2: Write ThemeSwitcher component**

Write `src/features/settings/components/ThemeSwitcher.tsx`:
```typescript
import { Segmented } from 'antd';
import { useSettingsStore } from '../store';

const options = [
  { label: '跟随系统', value: 'system' },
  { label: '浅色', value: 'light' },
  { label: '深色', value: 'dark' },
];

export function ThemeSwitcher() {
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);

  return (
    <Segmented
      options={options}
      value={theme}
      onChange={(val) => setTheme(val as 'system' | 'light' | 'dark')}
      size="small"
    />
  );
}
```

- [ ] **Step 3: Update main.tsx with theme-aware ConfigProvider**

Write `src/main.tsx`:
```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';
import { ConfigProvider, theme as antTheme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import App from './App';
import { useSettingsStore } from './features/settings/store';
import './styles/globals.css';

function ThemedApp() {
  const themeMode = useSettingsStore((s) => s.theme);
  const isDark = themeMode === 'dark'
    || (themeMode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: isDark ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm,
        token: {
          borderRadius: 6,
        },
      }}
    >
      <App />
    </ConfigProvider>
  );
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ThemedApp />
  </React.StrictMode>
);
```

- [ ] **Step 4: Commit**

```bash
git add src/features/settings/ src/main.tsx
git commit -m "feat: add theme system with Zustand store, Ant Design dark mode, system listener"
```

---

### Task 14: App Layout — Sidebar + Main Area

**Files:**
- Create: `src/components/AppLayout.tsx`
- Create: `src/components/StatusBar.tsx`
- Create: `src/stores/appStore.ts`
- Modify: `src/App.tsx`

- [ ] **Step 1: Write global app store**

Write `src/stores/appStore.ts`:
```typescript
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
```

- [ ] **Step 2: Write AppLayout component**

Write `src/components/AppLayout.tsx`:
```typescript
import { Layout, Button, Typography, Tooltip } from 'antd';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { useAppStore } from '../stores/appStore';

const { Sider, Content, Header } = Layout;

interface AppLayoutProps {
  sidebarContent: React.ReactNode;
  mainContent: React.ReactNode;
  statusBarContent?: React.ReactNode;
  onNewSession?: () => void;
  onOpenSettings?: () => void;
}

export function AppLayout({
  sidebarContent,
  mainContent,
  statusBarContent,
  onNewSession,
  onOpenSettings,
}: AppLayoutProps) {
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggle = useAppStore((s) => s.toggleSidebar);

  return (
    <Layout className="h-screen overflow-hidden">
      <Sider
        width={280}
        collapsedWidth={0}
        collapsed={collapsed}
        trigger={null}
        className="!bg-white dark:!bg-gray-900 border-r border-gray-200 dark:border-gray-700"
        theme="light"
      >
        <div className="flex flex-col h-full">
          {/* Sidebar header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <Typography.Title level={4} className="!mb-0">
              CodePilot
            </Typography.Title>
            <Tooltip title="New Session">
              <Button type="text" size="small" icon={<PlusOutlined />} onClick={onNewSession} />
            </Tooltip>
          </div>
          {/* Sidebar content */}
          <div className="flex-1 overflow-y-auto">
            {sidebarContent}
          </div>
          {/* Sidebar footer */}
          <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <Tooltip title="Settings">
              <Button type="text" size="small" icon={<SettingOutlined />} onClick={onOpenSettings} />
            </Tooltip>
            <Typography.Text type="secondary" className="text-xs">
              v0.1.0
            </Typography.Text>
          </div>
        </div>
      </Sider>
      <Layout>
        <Header className="!bg-white dark:!bg-gray-800 !px-2 !h-8 !leading-8 border-b border-gray-200 dark:border-gray-700 flex items-center">
          <Button
            type="text"
            size="small"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={toggle}
          />
        </Header>
        <Content className="relative overflow-hidden">
          {mainContent}
        </Content>
        {statusBarContent && (
          <div className="h-6 px-3 flex items-center text-xs bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 text-gray-500">
            {statusBarContent}
          </div>
        )}
      </Layout>
    </Layout>
  );
}
```

- [ ] **Step 3: Write StatusBar component**

Write `src/components/StatusBar.tsx`:
```typescript
import { useAppStore } from '../stores/appStore';

export function StatusBar() {
  const activeId = useAppStore((s) => s.activeSessionId);

  return (
    <>
      <span>{activeId ? 'Session active' : 'No active session'}</span>
    </>
  );
}
```

- [ ] **Step 4: Update App.tsx with layout**

Write `src/App.tsx`:
```typescript
import { useEffect } from 'react';
import { Typography } from 'antd';
import { AppLayout } from './components/AppLayout';
import { StatusBar } from './components/StatusBar';
import { useSettingsStore } from './features/settings/store';

function App() {
  const loadSettings = useSettingsStore((s) => s.loadSettings);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  return (
    <AppLayout
      sidebarContent={
        <div className="p-4">
          <Typography.Text type="secondary">No sessions yet</Typography.Text>
        </div>
      }
      mainContent={
        <div className="flex items-center justify-center h-full">
          <Typography.Text type="secondary">
            Create a new session to begin using Claude Code
          </Typography.Text>
        </div>
      }
      statusBarContent={<StatusBar />}
    />
  );
}

export default App;
```

- [ ] **Step 5: Verify layout renders**

Run:
```bash
cd D:/Code/AICoder
npm run tauri dev
```

Expected: Sidebar with "CodePilot" title, empty main area with placeholder text, status bar at bottom. Sidebar toggle works.

- [ ] **Step 6: Commit**

```bash
git add src/components/ src/stores/ src/App.tsx
git commit -m "feat: add AppLayout with collapsible sidebar, status bar, and global store"
```

---

### Task 15: System Tray + Window Close Behavior

**Files:**
- Modify: `src-tauri/src/lib.rs`
- Create: `src-tauri/src/tray.rs`
- Modify: `src-tauri/tauri.conf.json`

- [ ] **Step 1: Create tray module**

Write `src-tauri/src/tray.rs`:
```rust
use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    App, Manager,
};

pub fn setup_tray(app: &App) -> Result<(), Box<dyn std::error::Error>> {
    let show = MenuItem::with_id(app, "show", "Show CodePilot", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &quit])?;

    TrayIconBuilder::new()
        .icon(app.default_window_icon().unwrap().clone())
        .menu(&menu)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
            "quit" => {
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let tauri::tray::TrayIconEvent::DoubleClick { .. } = event {
                let app = tray.app_handle();
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
        })
        .build(app)?;

    Ok(())
}
```

- [ ] **Step 2: Add tray module and window close handler in lib.rs**

Add to top of `src-tauri/src/lib.rs`:
```rust
mod tray;
```

In the `.setup()` closure, add at the end (before `Ok(())`):
```rust
            // Setup system tray
            tray::setup_tray(app)?;

            // Handle window close: minimize to tray instead of quitting
            if let Some(window) = app.get_webview_window("main") {
                let win = window.clone();
                window.on_window_event(move |event| {
                    if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                        // For now, always minimize to tray
                        // TODO: Read close_behavior from settings ('minimize_to_tray' | 'exit' | 'ask')
                        api.prevent_close();
                        let _ = win.hide();
                    }
                });
            }
```

- [ ] **Step 3: Update tauri.conf.json to enable tray**

Ensure `src-tauri/tauri.conf.json` has in the `app` section:
```json
{
  "app": {
    "trayIcon": {
      "iconPath": "icons/icon.png"
    }
  }
}
```

- [ ] **Step 4: Verify tray works**

Run:
```bash
cd D:/Code/AICoder
npm run tauri dev
```

Expected:
- System tray icon appears in taskbar
- Closing the window hides it (doesn't quit)
- Double-click tray icon restores the window
- Right-click tray shows "Show CodePilot" and "Quit" menu
- "Quit" exits the app

- [ ] **Step 5: Commit**

```bash
git add src-tauri/src/tray.rs src-tauri/src/lib.rs src-tauri/tauri.conf.json
git commit -m "feat: add system tray with show/quit menu, window close minimizes to tray"
```

---

## Phase 3 Completion Checklist

- [ ] Theme store with dark/light/system modes
- [ ] Ant Design ConfigProvider synced with theme
- [ ] TailwindCSS dark: classes toggle correctly
- [ ] System theme change listener works
- [ ] AppLayout with collapsible sidebar, header, content, status bar
- [ ] Global app store (active session, sidebar state)
- [ ] System tray icon with context menu
- [ ] Window close → minimize to tray
- [ ] Double-click tray → restore window
- [ ] All changes committed

**Next Phase:** `plan-phase4-frontend-features.md` — Session sidebar, terminal integration, snippet management
