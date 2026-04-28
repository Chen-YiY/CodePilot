# CodePilot - Claude Code Desktop Manager

**Date**: 2026-04-27
**Status**: Approved
**Reference**: [智码 AICoder](https://gitee.com/bkywksj/aicoder-release)

---

## 1. Overview

CodePilot is a lightweight desktop application for managing Claude Code CLI sessions. It provides visual session management, integrated PTY terminal, and developer productivity tools — all in a native desktop experience.

### Key Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Scope | Core features first | Terminal + Session + Theme + Tray as MVP |
| Tech stack | Tauri 2.x + React 19 + Ant Design 6 | Matches reference project, mature ecosystem |
| Target platform | Windows 11 first | Developer's current environment |
| Data storage | SQLite (rusqlite, Rust side) | Performance, data safety, SQL query power |
| Terminal | tauri-plugin-pty + xterm.js 6 | Proven solution, community support |
| Authorization | Not in MVP | Reduce initial complexity |
| Auto-update | Not in MVP | Add in later iteration |

---

## 2. Architecture

### 2.1 Layered + Feature Module Pattern

```
┌─────────────────────────────────────────────┐
│              React 19 + TypeScript           │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐     │
│  │ Terminal  │ │ Session  │ │ Settings │ ... │
│  │ Feature   │ │ Feature  │ │ Feature  │     │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘     │
│       │            │            │             │
│  ┌────┴────────────┴────────────┴─────┐      │
│  │      Zustand Stores (per-feature)   │      │
│  └────────────────┬────────────────────┘      │
│                   │ Tauri invoke()             │
├───────────────────┼───────────────────────────┤
│              Tauri 2.x Bridge                 │
├───────────────────┼───────────────────────────┤
│              Rust Backend                     │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │ Commands │ │   DB     │ │   PTY    │      │
│  │ (domain) │ │ (SQLite) │ │ Manager  │      │
│  └──────────┘ └──────────┘ └──────────┘      │
└─────────────────────────────────────────────┘
```

### 2.2 Project Structure

```
CodePilot/
├── src-tauri/                    # Rust backend
│   ├── src/
│   │   ├── commands/             # Tauri commands by domain
│   │   │   ├── mod.rs
│   │   │   ├── session.rs        # Session CRUD commands
│   │   │   ├── terminal.rs       # PTY management commands
│   │   │   ├── config.rs         # Configuration commands
│   │   │   └── snippet.rs        # Snippet CRUD commands
│   │   ├── db/                   # SQLite data layer
│   │   │   ├── mod.rs
│   │   │   ├── connection.rs     # Connection pool management
│   │   │   ├── migrations.rs     # Schema migrations
│   │   │   └── repository.rs     # Generic CRUD helpers
│   │   ├── models/               # Data models
│   │   │   ├── mod.rs
│   │   │   ├── session.rs        # Session struct
│   │   │   ├── snippet.rs        # Snippet struct
│   │   │   └── config.rs         # Config struct
│   │   ├── pty/                  # PTY management
│   │   │   ├── mod.rs
│   │   │   └── manager.rs        # PTY instance lifecycle
│   │   └── lib.rs                # App entry, plugin registration
│   ├── Cargo.toml
│   └── tauri.conf.json
├── src/                          # React frontend
│   ├── features/                 # Feature modules
│   │   ├── terminal/             # Terminal feature
│   │   │   ├── components/
│   │   │   │   ├── TerminalTabs.tsx
│   │   │   │   ├── TerminalPane.tsx
│   │   │   │   └── TerminalStatusBar.tsx
│   │   │   ├── hooks/
│   │   │   │   ├── usePty.ts
│   │   │   │   └── useTerminalTheme.ts
│   │   │   └── store.ts
│   │   ├── session/              # Session feature
│   │   │   ├── components/
│   │   │   │   ├── SessionSidebar.tsx
│   │   │   │   ├── SessionCard.tsx
│   │   │   │   └── NewSessionDialog.tsx
│   │   │   ├── hooks/
│   │   │   │   └── useSession.ts
│   │   │   └── store.ts
│   │   ├── snippet/              # Snippet feature
│   │   │   ├── components/
│   │   │   │   ├── SnippetList.tsx
│   │   │   │   └── SnippetEditor.tsx
│   │   │   └── store.ts
│   │   └── settings/             # Settings feature
│   │       ├── components/
│   │       │   ├── SettingsPanel.tsx
│   │       │   └── ThemeSwitcher.tsx
│   │       └── store.ts
│   ├── components/               # Shared UI components
│   │   ├── AppLayout.tsx
│   │   └── StatusBar.tsx
│   ├── stores/                   # Global stores
│   │   └── appStore.ts
│   ├── styles/                   # Global styles
│   │   └── globals.css
│   ├── App.tsx                   # Root component
│   ├── main.tsx                  # Entry point
│   └── vite-env.d.ts
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.ts
└── docs/
    └── superpowers/
        └── specs/
            └── 2026-04-27-codepilot-design.md  # This file
```

### 2.3 Core Dependencies

| Layer | Dependency | Version | Purpose |
|-------|-----------|---------|---------|
| Framework | Tauri | 2.x stable | Desktop framework |
| Frontend | React | 19 | UI library |
| UI Components | Ant Design | 6 | Component library |
| CSS | TailwindCSS | 4 | Utility-first CSS |
| State | Zustand | 5 | State management |
| Terminal | xterm.js | 6 | Terminal emulator |
| Terminal Addons | @xterm/addon-fit | latest | Auto-resize |
| Terminal Addons | @xterm/addon-web-links | latest | Clickable URLs |
| Terminal Addons | @xterm/addon-serialize | latest | State persistence |
| PTY | tauri-plugin-pty | latest | PTY process management |
| Database | rusqlite | latest | SQLite bindings |
| Build | Vite | latest | Frontend bundler |
| Language | TypeScript | 5.8 | Type safety |

---

## 3. Terminal Management Module

### 3.1 Data Flow

```
User Input → xterm.js onData → Tauri invoke('pty_write', {id, data})
                                              ↓
                                      Rust PTY Manager
                                      (spawn / write / kill)
                                              ↓
PTY Output → Tauri Event 'pty-output-{id}' → xterm.js write()
```

### 3.2 Rust PTY Manager

Each PTY instance is tracked by a unique ID and associated with a session:

```rust
struct PtyInstance {
    id: String,           // Unique identifier
    session_id: String,   // Associated session
    shell: String,        // Shell path
    cwd: String,          // Working directory
}
```

Tauri Commands:

| Command | Input | Output | Description |
|---------|-------|--------|-------------|
| `pty_create` | session_id, cwd, shell? | pty_id | Spawn new PTY process |
| `pty_write` | pty_id, data | () | Write to PTY stdin |
| `pty_resize` | pty_id, cols, rows | () | Resize PTY dimensions |
| `pty_kill` | pty_id | () | Kill PTY process |

### 3.3 Frontend Components

- **TerminalTabs**: Tab bar, one tab per session, drag-to-reorder
- **TerminalPane**: xterm.js instance with FitAddon + WebLinksAddon
- **TerminalStatusBar**: Display cwd, shell type, connection status

### 3.4 Key Features

- Multi-tab: each tab = 1 PTY process + 1 xterm instance (1:1 mapping)
- Claude Code launch: execute `claude` command in PTY with optional CLI args
- Auto-resize: FitAddon adjusts cols/rows on window resize, triggers `pty_resize`
- Clipboard: text paste support; image paste with base64 preview
- Shell detection: Windows defaults to PowerShell, fallback to CMD
- Session switch: serialize/deserialize xterm buffer via addon-serialize

---

## 4. Session Management Module

### 4.1 Database Schema

```sql
CREATE TABLE sessions (
    id           TEXT PRIMARY KEY,
    title        TEXT NOT NULL,
    project_path TEXT,
    color        TEXT,
    is_favorite  BOOLEAN DEFAULT FALSE,
    cli_args     TEXT,
    shell        TEXT,
    pty_id       TEXT,
    created_at   TEXT NOT NULL,
    updated_at   TEXT NOT NULL
);

CREATE TABLE snippets (
    id         TEXT PRIMARY KEY,
    title      TEXT NOT NULL,
    content    TEXT NOT NULL,
    category   TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
```

### 4.2 Sidebar Layout

The sidebar displays sessions grouped by project directory, with favorites pinned at the top:

1. Search bar (filter by title/path)
2. Favorites section (pinned, always expanded)
3. Project groups (collapsible, auto-collapse when >3 sessions)
4. Snippets section
5. Settings & History links

### 4.3 Session Operations

| Operation | Behavior |
|-----------|----------|
| New session | Select/input project path → create PTY → launch Claude Code |
| Switch session | Save current xterm buffer → switch to target session's xterm |
| Favorite | Toggle `is_favorite`, pinned to top |
| Color mark | 6 preset colors for visual distinction |
| Clone session | Copy config (path, CLI args), create new PTY |
| Delete session | Kill PTY → remove DB record |
| Snippet insert | Select snippet → write to active PTY |

### 4.4 Relative Time Display

- Under 1 minute: "刚刚"
- Under 60 minutes: "X 分钟前"
- Under 24 hours: "X 小时前"
- Under 30 days: "X 天前"
- Over 30 days: absolute date

---

## 5. Theme System

### 5.1 Theme Modes

Three modes stored in settings:

| Mode | Behavior |
|------|----------|
| `system` (default) | Follow OS preference via `matchMedia` |
| `light` | Force light theme |
| `dark` | Force dark theme |

### 5.2 Implementation

- **Ant Design**: `ConfigProvider` with `theme.algorithm` (defaultAlgorithm / darkAlgorithm)
- **TailwindCSS**: `dark:` prefix + `document.documentElement.classList.toggle('dark')`
- **xterm.js**: Independent terminal theme, synced with app theme via `useTerminalTheme` hook

---

## 6. System Tray

### 6.1 Behavior

- Uses `tauri-plugin-tray` (Tauri 2.x plugin)
- Close button behavior configurable: minimize to tray / exit / ask each time
- Double-click tray icon restores main window
- Right-click context menu: Show Window / New Session / Exit

### 6.2 Settings Storage

Close behavior stored in `settings` table:

```sql
INSERT INTO settings (key, value) VALUES ('close_behavior', 'minimize_to_tray');
-- Values: 'minimize_to_tray' | 'exit' | 'ask'
```

---

## 7. Future Expansion (Post-MVP)

These features are deferred to later iterations:

| Feature | Priority | Notes |
|---------|----------|-------|
| Claude history browser | P1 | Read Claude Code JSONL files, search/export |
| Token statistics | P1 | Parse API usage data, visualization |
| API config management | P2 | Multi-profile API keys/endpoints |
| MCP server management | P2 | Visual config editor for MCP servers |
| CLAUDE.md editor | P2 | In-app editor for project/global CLAUDE.md |
| Auto-update | P2 | Tauri Updater + GitHub/Gitee Release |
| Multi-instance isolation | P3 | Independent CLAUDE_CONFIG_DIR per instance |
| Authorization system | P3 | Rust-side license gate + HMAC cache |
| Session export | P3 | Markdown/HTML export with metadata |

---

## 8. Error Handling Strategy

| Error Type | Handling |
|------------|----------|
| PTY spawn failure | Show error dialog, suggest checking shell/Claude CLI installation |
| SQLite write failure | Log error, retry once, show notification if persistent |
| Invalid project path | Validate before PTY creation, show validation message |
| Claude CLI not found | Detect on startup, show setup guide in empty state |
| Window state corruption | Reset to defaults, log warning |

---

## 9. Testing Strategy

| Layer | Approach |
|-------|----------|
| Rust commands | Unit tests with in-memory SQLite |
| React components | Vitest + React Testing Library |
| Integration | Manual testing with Claude Code CLI |
| E2E | Future: Playwright or Tauri WebDriver |
