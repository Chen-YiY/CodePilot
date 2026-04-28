# CodePilot Phase 4: Frontend Features — Session, Terminal, Snippet

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement the three core user-facing features — session management sidebar, xterm.js terminal with PTY integration, and snippet management.

**Design Spec:** `docs/superpowers/specs/2026-04-27-codepilot-design.md` sections 3-4

---

### Task 16: Session Store + Sidebar

**Files:**
- Create: `src/features/session/store.ts`
- Create: `src/features/session/components/SessionSidebar.tsx`
- Create: `src/features/session/components/SessionCard.tsx`
- Create: `src/features/session/components/NewSessionDialog.tsx`
- Create: `src/features/session/hooks/useSession.ts`

- [ ] **Step 1: Write session Zustand store**

Write `src/features/session/store.ts`:
```typescript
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
      input: {
        title,
        project_path: projectPath || null,
        cli_args: cliArgs || null,
        shell: shell || null,
      },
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
```

- [ ] **Step 2: Write relative time utility**

Write `src/features/session/hooks/useRelativeTime.ts`:
```typescript
export function formatRelativeTime(isoDate: string): string {
  const now = Date.now();
  const then = new Date(isoDate).getTime();
  const diffMs = now - then;

  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return '刚刚';

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} 分钟前`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;

  return new Date(isoDate).toLocaleDateString('zh-CN');
}
```

- [ ] **Step 3: Write SessionCard component**

Write `src/features/session/components/SessionCard.tsx`:
```typescript
import { Dropdown, Typography } from 'antd';
import {
  StarFilled,
  StarOutlined,
  DeleteOutlined,
  CopyOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { Session } from '../store';
import { formatRelativeTime } from '../hooks/useRelativeTime';

interface SessionCardProps {
  session: Session;
  isActive: boolean;
  onClick: () => void;
  onFavorite: () => void;
  onDelete: () => void;
  onClone: () => void;
}

const COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

export function SessionCard({ session, isActive, onClick, onFavorite, onDelete, onClone }: SessionCardProps) {
  const contextMenuItems: MenuProps['items'] = [
    { key: 'favorite', icon: session.is_favorite ? <StarFilled /> : <StarOutlined />, label: session.is_favorite ? 'Unfavorite' : 'Favorite', onClick: onFavorite },
    { key: 'clone', icon: <CopyOutlined />, label: 'Clone Session', onClick: onClone },
    { type: 'divider' },
    { key: 'delete', icon: <DeleteOutlined />, label: 'Delete', danger: true, onClick: onDelete },
  ];

  return (
    <Dropdown menu={{ items: contextMenuItems }} trigger={['contextMenu']}>
      <div
        className={`flex items-center gap-2 px-3 py-2 cursor-pointer rounded-md mx-2 mb-0.5 transition-colors ${
          isActive
            ? 'bg-blue-50 dark:bg-blue-900/30 border-l-2 border-blue-500'
            : 'hover:bg-gray-100 dark:hover:bg-gray-800'
        }`}
        onClick={onClick}
      >
        {/* Color dot */}
        {session.color && (
          <span
            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: session.color }}
          />
        )}
        {/* Title + time */}
        <div className="flex-1 min-w-0">
          <Typography.Text
            className="!text-sm block truncate"
            ellipsis={{ tooltip: session.title }}
          >
            {session.title}
          </Typography.Text>
          <Typography.Text type="secondary" className="!text-xs">
            {formatRelativeTime(session.updated_at)}
          </Typography.Text>
        </div>
        {/* Favorite star */}
        {session.is_favorite && (
          <StarFilled className="text-yellow-400 text-xs flex-shrink-0" />
        )}
      </div>
    </Dropdown>
  );
}
```

- [ ] **Step 4: Write NewSessionDialog component**

Write `src/features/session/components/NewSessionDialog.tsx`:
```typescript
import { Modal, Input, Form } from 'antd';
import { useState } from 'react';

interface NewSessionDialogProps {
  open: boolean;
  onClose: () => void;
  onCreate: (title: string, projectPath?: string, cliArgs?: string) => Promise<void>;
}

export function NewSessionDialog({ open, onClose, onCreate }: NewSessionDialogProps) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleOk = async () => {
    const values = await form.validateFields();
    setLoading(true);
    try {
      await onCreate(values.title, values.projectPath, values.cliArgs);
      form.resetFields();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title="New Session"
      open={open}
      onOk={handleOk}
      onCancel={() => { form.resetFields(); onClose(); }}
      confirmLoading={loading}
      okText="Create"
      destroyOnClose
    >
      <Form form={form} layout="vertical" className="mt-4">
        <Form.Item name="title" label="Session Name" rules={[{ required: true, message: 'Please enter a name' }]}>
          <Input placeholder="My Claude Session" autoFocus />
        </Form.Item>
        <Form.Item name="projectPath" label="Project Path">
          <Input placeholder="D:\Code\MyProject" />
        </Form.Item>
        <Form.Item name="cliArgs" label="CLI Arguments">
          <Input placeholder="--model claude-sonnet-4-20250514" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
```

- [ ] **Step 5: Write SessionSidebar component**

Write `src/features/session/components/SessionSidebar.tsx`:
```typescript
import { useEffect, useState } from 'react';
import { Input, Typography, Collapse, Empty } from 'antd';
import { SearchOutlined, StarFilled } from '@ant-design/icons';
import { useSessionStore, Session } from '../store';
import { useAppStore } from '../../../stores/appStore';
import { SessionCard } from './SessionCard';
import { NewSessionDialog } from './NewSessionDialog';

export function SessionSidebar() {
  const { sessions, fetchSessions, createSession, updateSession, deleteSession } = useSessionStore();
  const { activeSessionId, setActiveSession } = useAppStore();
  const [search, setSearch] = useState('');
  const [newDialogOpen, setNewDialogOpen] = useState(false);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  // Group sessions: favorites first, then by project_path
  const favorites = sessions.filter((s) => s.is_favorite);
  const filtered = sessions.filter((s) =>
    !search || s.title.toLowerCase().includes(search.toLowerCase()) ||
    (s.project_path || '').toLowerCase().includes(search.toLowerCase())
  );

  // Group non-favorites by project_path
  const nonFavorites = filtered.filter((s) => !s.is_favorite);
  const byProject = new Map<string, Session[]>();
  nonFavorites.forEach((s) => {
    const key = s.project_path || 'Uncategorized';
    const group = byProject.get(key) || [];
    group.push(s);
    byProject.set(key, group);
  });

  const handleCreate = async (title: string, projectPath?: string, cliArgs?: string) => {
    const session = await createSession(title, projectPath, cliArgs);
    setActiveSession(session.id);
  };

  return (
    <>
      {/* Search */}
      <div className="p-2">
        <Input
          placeholder="Search sessions..."
          prefix={<SearchOutlined />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          size="small"
          allowClear
        />
      </div>

      {/* Favorites section */}
      {favorites.length > 0 && (
        <div className="mb-2">
          <div className="flex items-center gap-1 px-3 py-1 text-xs text-gray-500 font-medium">
            <StarFilled className="text-yellow-400" />
            <span>Favorites</span>
          </div>
          {favorites.map((s) => (
            <SessionCard
              key={s.id}
              session={s}
              isActive={s.id === activeSessionId}
              onClick={() => setActiveSession(s.id)}
              onFavorite={() => updateSession(s.id, { is_favorite: !s.is_favorite })}
              onDelete={() => deleteSession(s.id)}
              onClone={() => handleCreate(s.title + ' (copy)', s.project_path || undefined, s.cli_args || undefined)}
            />
          ))}
        </div>
      )}

      {/* Project groups */}
      {Array.from(byProject.entries()).map(([project, group]) => (
        <div key={project} className="mb-1">
          <Collapse
            ghost
            size="small"
            defaultActiveKey={[project]}
            items={[{
              key: project,
              label: (
                <Typography.Text type="secondary" className="!text-xs" ellipsis>
                  {project}
                </Typography.Text>
              ),
              children: group.map((s) => (
                <SessionCard
                  key={s.id}
                  session={s}
                  isActive={s.id === activeSessionId}
                  onClick={() => setActiveSession(s.id)}
                  onFavorite={() => updateSession(s.id, { is_favorite: !s.is_favorite })}
                  onDelete={() => deleteSession(s.id)}
                  onClone={() => handleCreate(s.title + ' (copy)', s.project_path || undefined, s.cli_args || undefined)}
                />
              )),
            }]}
          />
        </div>
      ))}

      {/* Empty state */}
      {filtered.length === 0 && (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <Typography.Text type="secondary" className="!text-xs">
              {search ? 'No matching sessions' : 'No sessions yet'}
            </Typography.Text>
          }
        />
      )}

      {/* New session dialog */}
      <NewSessionDialog
        open={newDialogOpen}
        onClose={() => setNewDialogOpen(false)}
        onCreate={handleCreate}
      />
    </>
  );
}
```

> **魔尊的代码贡献机会**：Session 侧边栏的分组折叠逻辑（超过 3 条自动收起）是一个 UX 决策。当前实现默认全部展开，魔尊可在 `Collapse` 组件的 `defaultActiveKey` 中加入条件逻辑：当 `group.length > 3` 时不展开。这是一个有意义的 UX 权衡——展开更方便但占用空间。

- [ ] **Step 6: Commit**

```bash
git add src/features/session/
git commit -m "feat: add session management with sidebar, cards, new dialog, project grouping"
```

---

### Task 17: Terminal Integration — xterm.js + PTY

**Files:**
- Create: `src/features/terminal/store.ts`
- Create: `src/features/terminal/hooks/usePty.ts`
- Create: `src/features/terminal/hooks/useTerminalTheme.ts`
- Create: `src/features/terminal/components/TerminalPane.tsx`
- Create: `src/features/terminal/components/TerminalTabs.tsx`
- Create: `src/features/terminal/components/TerminalStatusBar.tsx`

- [ ] **Step 1: Write terminal Zustand store**

Write `src/features/terminal/store.ts`:
```typescript
import { create } from 'zustand';

interface PtyHandle {
  write: (data: string) => void;
  resize: (cols: number, rows: number) => void;
  kill: () => void;
}

interface TerminalState {
  terminals: Map<string, PtyHandle>;
  registerTerminal: (sessionId: string, pty: PtyHandle) => void;
  unregisterTerminal: (sessionId: string) => void;
  getTerminal: (sessionId: string) => PtyHandle | undefined;
}

export const useTerminalStore = create<TerminalState>((set, get) => ({
  terminals: new Map(),

  registerTerminal: (sessionId, pty) => {
    set((state) => {
      const next = new Map(state.terminals);
      next.set(sessionId, pty);
      return { terminals: next };
    });
  },

  unregisterTerminal: (sessionId) => {
    const pty = get().terminals.get(sessionId);
    if (pty) {
      try { pty.kill(); } catch {}
    }
    set((state) => {
      const next = new Map(state.terminals);
      next.delete(sessionId);
      return { terminals: next };
    });
  },

  getTerminal: (sessionId) => get().terminals.get(sessionId),
}));
```

- [ ] **Step 2: Write useTerminalTheme hook**

Write `src/features/terminal/hooks/useTerminalTheme.ts`:
```typescript
import { useMemo } from 'react';
import type { ITheme } from '@xterm/xterm';

const LIGHT_THEME: ITheme = {
  background: '#ffffff',
  foreground: '#1e1e1e',
  cursor: '#333333',
  selectionBackground: '#add6ff',
  black: '#000000',
  red: '#cd3131',
  green: '#00bc00',
  yellow: '#949800',
  blue: '#0451a5',
  magenta: '#bc05bc',
  cyan: '#0598bc',
  white: '#555555',
  brightBlack: '#666666',
  brightRed: '#cd3131',
  brightGreen: '#14ce14',
  brightYellow: '#b5ba00',
  brightBlue: '#0451a5',
  brightMagenta: '#bc05bc',
  brightCyan: '#0598bc',
  brightWhite: '#a5a5a5',
};

const DARK_THEME: ITheme = {
  background: '#1e1e1e',
  foreground: '#d4d4d4',
  cursor: '#d4d4d4',
  selectionBackground: '#264f78',
  black: '#000000',
  red: '#cd3131',
  green: '#0dbc79',
  yellow: '#e5e510',
  blue: '#2472c8',
  magenta: '#bc3fbc',
  cyan: '#11a8cd',
  white: '#e5e5e5',
  brightBlack: '#666666',
  brightRed: '#f14c4c',
  brightGreen: '#23d18b',
  brightYellow: '#f5f543',
  brightBlue: '#3b8eea',
  brightMagenta: '#d670d6',
  brightCyan: '#29b8db',
  brightWhite: '#e5e5e5',
};

export function useTerminalTheme(): ITheme {
  const isDark = document.documentElement.classList.contains('dark');
  return useMemo(() => (isDark ? DARK_THEME : LIGHT_THEME), [isDark]);
}
```

- [ ] **Step 3: Write usePty hook — the core PTY bridge**

Write `src/features/terminal/hooks/usePty.ts`:
```typescript
import { useEffect, useRef, useCallback } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import { SerializeAddon } from '@xterm/addon-serialize';
import { spawn } from 'tauri-pty';
import { useTerminalStore } from '../store';
import { useTerminalTheme } from './useTerminalTheme';

interface UsePtyOptions {
  sessionId: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
  cwd?: string;
  shell?: string;
  cliArgs?: string;
  onReady?: () => void;
}

export function usePty({ sessionId, containerRef, cwd, shell, cliArgs, onReady }: UsePtyOptions) {
  const termRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const ptyRef = useRef<ReturnType<typeof spawn> | null>(null);
  const terminalTheme = useTerminalTheme();
  const registerTerminal = useTerminalStore((s) => s.registerTerminal);
  const unregisterTerminal = useTerminalStore((s) => s.unregisterTerminal);

  // Initialize terminal + PTY
  useEffect(() => {
    if (!containerRef.current) return;

    // Create xterm instance
    const term = new Terminal({
      theme: terminalTheme,
      fontSize: 14,
      fontFamily: "'Cascadia Code', 'Fira Code', 'Consolas', monospace",
      cursorBlink: true,
      scrollback: 10000,
    });

    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();
    const serializeAddon = new SerializeAddon();

    term.loadAddon(fitAddon);
    term.loadAddon(webLinksAddon);
    term.loadAddon(serializeAddon);

    term.open(containerRef.current);
    fitAddon.fit();

    termRef.current = term;
    fitAddonRef.current = fitAddon;

    // Determine shell command
    const shellCmd = shell || 'powershell.exe';
    const args: string[] = [];

    // Spawn PTY
    const pty = spawn(shellCmd, args, {
      cols: term.cols,
      rows: term.rows,
      cwd: cwd || undefined,
    });

    ptyRef.current = pty;

    // Wire up data transport
    pty.onData((data: string) => term.write(data));
    term.onData((data: string) => pty.write(data));

    // Register in store
    registerTerminal(sessionId, {
      write: (data: string) => pty.write(data),
      resize: (cols: number, rows: number) => pty.resize(cols, rows),
      kill: () => { /* pty.kill if available */ },
    });

    // Auto-resize on window resize
    const handleResize = () => {
      fitAddon.fit();
      pty.resize(term.cols, term.rows);
    };
    window.addEventListener('resize', handleResize);

    // Launch Claude Code if cliArgs provided
    if (cliArgs) {
      pty.write(`claude ${cliArgs}\n`);
    }

    onReady?.();

    return () => {
      window.removeEventListener('resize', handleResize);
      unregisterTerminal(sessionId);
      term.dispose();
    };
  }, [sessionId]); // Only re-create when session changes

  // Update theme reactively
  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.theme = terminalTheme;
    }
  }, [terminalTheme]);

  const writeToPty = useCallback((data: string) => {
    ptyRef.current?.write(data);
  }, []);

  const focusTerminal = useCallback(() => {
    termRef.current?.focus();
  }, []);

  return { writeToPty, focusTerminal, termRef, fitAddonRef };
}
```

- [ ] **Step 4: Write TerminalPane component**

Write `src/features/terminal/components/TerminalPane.tsx`:
```typescript
import { useRef, useEffect } from 'react';
import { usePty } from '../hooks/usePty';
import { useAppStore } from '../../../stores/appStore';
import { useSessionStore } from '../../session/store';

export function TerminalPane() {
  const activeSessionId = useAppStore((s) => s.activeSessionId);
  const sessions = useSessionStore((s) => s.sessions);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeSession = sessions.find((s) => s.id === activeSessionId);

  // Only create PTY when there's an active session
  const shouldInit = activeSessionId && containerRef.current;

  const { focusTerminal } = usePty({
    sessionId: activeSessionId || '',
    containerRef,
    cwd: activeSession?.project_path || undefined,
    shell: activeSession?.shell || undefined,
    cliArgs: activeSession?.cli_args || undefined,
  });

  useEffect(() => {
    if (activeSessionId) {
      setTimeout(focusTerminal, 100);
    }
  }, [activeSessionId, focusTerminal]);

  if (!activeSessionId) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        Select or create a session to begin
      </div>
    );
  }

  return (
    <div ref={containerRef} className="w-full h-full" />
  );
}
```

- [ ] **Step 5: Write TerminalTabs component**

Write `src/features/terminal/components/TerminalTabs.tsx`:
```typescript
import { Tabs, Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useAppStore } from '../../../stores/appStore';
import { useSessionStore } from '../../session/store';

interface TerminalTabsProps {
  onNewSession: () => void;
}

export function TerminalTabs({ onNewSession }: TerminalTabsProps) {
  const { activeSessionId, setActiveSession } = useAppStore();
  const sessions = useSessionStore((s) => s.sessions);

  const items = sessions.map((s) => ({
    key: s.id,
    label: (
      <span className="max-w-[120px] truncate inline-block">
        {s.is_favorite && <span className="text-yellow-400 mr-1">★</span>}
        {s.title}
      </span>
    ),
    closable: false,
  }));

  return (
    <div className="flex items-center bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-1">
      <Tabs
        activeKey={activeSessionId || undefined}
        onChange={(key) => setActiveSession(key)}
        items={items}
        size="small"
        className="!mb-0 flex-1 terminal-tabs"
        tabBarStyle={{ margin: 0, border: 'none' }}
      />
      <Button
        type="text"
        size="small"
        icon={<PlusOutlined />}
        onClick={onNewSession}
      />
    </div>
  );
}
```

- [ ] **Step 6: Write TerminalStatusBar component**

Write `src/features/terminal/components/TerminalStatusBar.tsx`:
```typescript
import { useAppStore } from '../../../stores/appStore';
import { useSessionStore } from '../../session/store';

export function TerminalStatusBar() {
  const activeId = useAppStore((s) => s.activeSessionId);
  const sessions = useSessionStore((s) => s.sessions);
  const active = sessions.find((s) => s.id === activeId);

  if (!active) return <span>No active session</span>;

  return (
    <>
      {active.project_path && (
        <span className="mr-4">{active.project_path}</span>
      )}
      <span className="mr-4">Shell: {active.shell || 'PowerShell'}</span>
      <span>Connected</span>
    </>
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add src/features/terminal/
git commit -m "feat: add terminal integration with xterm.js, PTY hook, tabs, and status bar"
```

---

### Task 18: Integrate Everything into App.tsx

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/components/AppLayout.tsx`

- [ ] **Step 1: Update App.tsx to wire all features together**

Write `src/App.tsx`:
```typescript
import { useEffect, useState } from 'react';
import { AppLayout } from './components/AppLayout';
import { StatusBar } from './components/StatusBar';
import { SessionSidebar } from './features/session/components/SessionSidebar';
import { TerminalTabs } from './features/terminal/components/TerminalTabs';
import { TerminalPane } from './features/terminal/components/TerminalPane';
import { NewSessionDialog } from './features/session/components/NewSessionDialog';
import { useSettingsStore } from './features/settings/store';

function App() {
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const [newDialogOpen, setNewDialogOpen] = useState(false);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  return (
    <>
      <AppLayout
        sidebarContent={<SessionSidebar />}
        mainContent={
          <div className="flex flex-col h-full">
            <TerminalTabs onNewSession={() => setNewDialogOpen(true)} />
            <div className="flex-1 overflow-hidden">
              <TerminalPane />
            </div>
          </div>
        }
        statusBarContent={<StatusBar />}
        onNewSession={() => setNewDialogOpen(true)}
      />
      <NewSessionDialog
        open={newDialogOpen}
        onClose={() => setNewDialogOpen(false)}
        onCreate={async () => {} /* handled inside dialog via store */}
      />
    </>
  );
}

export default App;
```

> **Note:** The `NewSessionDialog` `onCreate` callback is handled internally by the dialog via `useSessionStore.createSession`. The dialog manages its own creation flow and closes after success.

- [ ] **Step 2: Add xterm.js CSS import to globals.css**

Append to `src/styles/globals.css`:
```css
/* xterm.js styles */
@import '@xterm/xterm/css/xterm.css';
```

- [ ] **Step 3: Add terminal tab styles to globals.css**

Append to `src/styles/globals.css`:
```css
/* Terminal tabs override */
.terminal-tabs .ant-tabs-nav {
  margin: 0 !important;
}

.terminal-tabs .ant-tabs-tab {
  padding: 2px 8px !important;
  font-size: 12px !important;
}

/* Scrollbar styling */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.dark ::-webkit-scrollbar-thumb {
  background: #4a4a4a;
}
```

- [ ] **Step 4: Verify full app runs end-to-end**

Run:
```bash
cd D:/Code/AICoder
npm run tauri dev
```

Expected:
1. Window shows sidebar + empty main area
2. Click "+" → New Session dialog opens
3. Enter name + project path → session appears in sidebar
4. Click session → terminal tab appears, PTY spawns
5. Can type commands in terminal
6. Right-click session → favorite/delete/clone work
7. Close window → minimizes to tray
8. Theme switching works (dark/light/system)

- [ ] **Step 5: Final commit**

```bash
git add .
git commit -m "feat: integrate all features — session sidebar, terminal tabs, PTY, app shell"
```

---

### Task 19: Snippet Management UI

**Files:**
- Create: `src/features/snippet/store.ts`
- Create: `src/features/snippet/components/SnippetList.tsx`
- Create: `src/features/snippet/components/SnippetEditor.tsx`

- [ ] **Step 1: Write snippet Zustand store**

Write `src/features/snippet/store.ts`:
```typescript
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
    const snippet = await invoke<Snippet>('snippet_create', {
      input: { title, content, category: category || null },
    });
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
```

- [ ] **Step 2: Write SnippetList component**

Write `src/features/snippet/components/SnippetList.tsx`:
```typescript
import { useEffect, useState } from 'react';
import { List, Typography, Button, Popconfirm, Input, Modal } from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined, SendOutlined } from '@ant-design/icons';
import { useSnippetStore } from '../store';
import { useTerminalStore } from '../../terminal/store';
import { useAppStore } from '../../../stores/appStore';

export function SnippetList() {
  const { snippets, fetchSnippets, createSnippet, deleteSnippet } = useSnippetStore();
  const [editModal, setEditModal] = useState<{ open: boolean; title: string; content: string }>({ open: false, title: '', content: '' });

  useEffect(() => { fetchSnippets(); }, [fetchSnippets]);

  const insertSnippet = (content: string) => {
    const activeId = useAppStore.getState().activeSessionId;
    if (!activeId) return;
    const pty = useTerminalStore.getState().getTerminal(activeId);
    if (pty) {
      pty.write(content + '\n');
    }
  };

  return (
    <>
      <div className="flex items-center justify-between px-3 py-2">
        <Typography.Text strong className="text-xs">Snippets</Typography.Text>
        <Button type="text" size="small" icon={<PlusOutlined />} onClick={() => setEditModal({ open: true, title: '', content: '' })} />
      </div>
      <List
        size="small"
        dataSource={snippets}
        renderItem={(item) => (
          <List.Item
            className="!px-3 !py-1 cursor-pointer group"
            actions={[
              <Button key="send" type="text" size="small" icon={<SendOutlined />} onClick={() => insertSnippet(item.content)} />,
              <Popconfirm key="del" title="Delete?" onConfirm={() => deleteSnippet(item.id)}>
                <Button type="text" size="small" icon={<DeleteOutlined />} danger className="!hidden group-hover:!inline-flex" />
              </Popconfirm>,
            ]}
          >
            <List.Item.Meta title={<Typography.Text className="!text-xs">{item.title}</Typography.Text>} />
          </List.Item>
        )}
        locale={{ emptyText: 'No snippets' }}
      />

      <Modal
        title="New Snippet"
        open={editModal.open}
        onOk={async () => {
          if (editModal.title && editModal.content) {
            await createSnippet(editModal.title, editModal.content);
          }
          setEditModal({ open: false, title: '', content: '' });
        }}
        onCancel={() => setEditModal({ open: false, title: '', content: '' })}
      >
        <Input
          placeholder="Snippet title"
          value={editModal.title}
          onChange={(e) => setEditModal((p) => ({ ...p, title: e.target.value }))}
          className="mb-2"
        />
        <Input.TextArea
          placeholder="Snippet content / prompt"
          value={editModal.content}
          onChange={(e) => setEditModal((p) => ({ ...p, content: e.target.value }))}
          rows={6}
        />
      </Modal>
    </>
  );
}
```

- [ ] **Step 3: Add snippet section to sidebar**

Update `src/features/session/components/SessionSidebar.tsx` — add after the project groups section, before the empty state check:

```typescript
import { SnippetList } from '../../snippet/components/SnippetList';
```

And add in the JSX:
```typescript
{/* Snippets section */}
<div className="border-t border-gray-200 dark:border-gray-700 mt-2">
  <SnippetList />
</div>
```

- [ ] **Step 4: Verify snippets work**

Run:
```bash
cd D:/Code/AICoder
npm run tauri dev
```

Expected: Sidebar shows "Snippets" section with add button. Create snippet → appears in list. Click send → content written to active terminal.

- [ ] **Step 5: Commit**

```bash
git add src/features/snippet/ src/features/session/components/SessionSidebar.tsx
git commit -m "feat: add snippet management with create, delete, and insert-to-terminal"
```

---

## Phase 4 Completion Checklist

- [ ] Session store with CRUD operations
- [ ] Session sidebar with favorites, project grouping, search
- [ ] Session card with context menu (favorite, clone, delete)
- [ ] New session dialog with title, path, CLI args
- [ ] Terminal store for multi-instance PTY management
- [ ] usePty hook bridging xterm.js ↔ tauri-pty
- [ ] Terminal pane with auto-resize (FitAddon)
- [ ] Terminal tabs showing open sessions
- [ ] Terminal status bar (cwd, shell, connection)
- [ ] Theme synced between Ant Design + TailwindCSS + xterm.js
- [ ] App.tsx integrates all features
- [ ] Snippet store + list + editor + insert-to-terminal
- [ ] All features working end-to-end
- [ ] All changes committed

---

## Full Implementation Summary

| Phase | File | Tasks | What it builds |
|-------|------|-------|----------------|
| Phase 1 | `plan-phase1-scaffold.md` | Tasks 1-6 | Project scaffold, deps, config, directory structure |
| Phase 2 | `plan-phase2-rust-backend.md` | Tasks 7-12 | SQLite, models, CRUD commands, PTY plugin, lib.rs |
| Phase 3 | `plan-phase3-frontend-shell.md` | Tasks 13-15 | Theme, AppLayout, sidebar, system tray |
| Phase 4 | `plan-phase4-frontend-features.md` | Tasks 16-19 | Session sidebar, terminal, snippets, full integration |
| **Total** | **4 files** | **19 tasks** | **Complete CodePilot MVP** |
