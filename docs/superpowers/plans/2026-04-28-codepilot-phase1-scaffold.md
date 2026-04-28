# CodePilot Phase 1: Project Scaffold & Dependencies

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Initialize Tauri 2.x project with React 19 + TypeScript, install all dependencies, create directory structure.

**Architecture:** Layered feature-module pattern. Rust backend handles SQLite + PTY via Tauri Commands. React frontend organized by feature domains (terminal, session, snippet, settings).

**Tech Stack:** Tauri 2.x | React 19 | TypeScript 5.8 | Ant Design 5 | TailwindCSS 4 | Zustand 5 | xterm.js 6 | tauri-plugin-pty | rusqlite

**Design Spec:** `docs/superpowers/specs/2026-04-27-codepilot-design.md`

---

## File Structure Map

This phase creates the following skeleton:

```
D:/Code/AICoder/
├── docs/superpowers/specs/          # (already exists)
├── docs/superpowers/plans/          # (already exists)
├── src-tauri/
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   ├── capabilities/
│   │   └── default.json
│   ├── src/
│   │   ├── commands/                # (empty dirs, created in phase 2)
│   │   ├── db/
│   │   ├── models/
│   │   ├── pty/
│   │   └── lib.rs
│   └── icons/
├── src/
│   ├── features/
│   │   ├── terminal/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   └── store.ts
│   │   ├── session/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   └── store.ts
│   │   ├── snippet/
│   │   │   ├── components/
│   │   │   └── store.ts
│   │   └── settings/
│   │       ├── components/
│   │       └── store.ts
│   ├── components/
│   ├── stores/
│   ├── styles/
│   │   └── globals.css
│   ├── App.tsx
│   ├── main.tsx
│   └── vite-env.d.ts
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
└── .gitignore
```

---

### Task 1: Create Tauri 2.x Project

**Files:**
- Create: `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, etc.

- [ ] **Step 1: Scaffold Tauri 2.x + React + TypeScript project**

Run:
```bash
cd D:/Code/AICoder
npm create tauri-app@latest -- --template react-ts --manager npm codepilot-app .
```

If the interactive prompt appears instead, select:
- Project name: `codepilot`
- Frontend language: `TypeScript`
- Package manager: `npm`
- UI template: `React`
- UI flavor: `TypeScript`

> Note: If the `.` target directory is non-empty (has docs/), the scaffold may fail.
> In that case, scaffold to a temp dir and move files:
> ```bash
> npm create tauri-app@latest codepilot-temp
> # Then move all files from codepilot-temp/ to D:/Code/AICoder/
> # Keep the existing docs/ directory
> ```

- [ ] **Step 2: Verify project runs**

Run:
```bash
cd D:/Code/AICoder
npm run tauri dev
```

Expected: A Tauri window opens with the default "Welcome to Tauri" page.
Press Ctrl+C to stop the dev server.

- [ ] **Step 3: Initialize git and commit scaffold**

```bash
cd D:/Code/AICoder
git init
git add .
git commit -m "chore: scaffold Tauri 2.x + React + TypeScript project"
```

---

### Task 2: Install Frontend Dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install UI and state management packages**

Run:
```bash
cd D:/Code/AICoder
npm install antd @ant-design/icons zustand
```

- [ ] **Step 2: Install TailwindCSS 4 with Vite plugin**

Run:
```bash
npm install tailwindcss @tailwindcss/vite
```

- [ ] **Step 3: Install xterm.js 6 and addons**

Run:
```bash
npm install @xterm/xterm @xterm/addon-fit @xterm/addon-web-links @xterm/addon-serialize
```

- [ ] **Step 4: Install tauri-pty (JS API for PTY plugin)**

Run:
```bash
npm install tauri-pty
```

- [ ] **Step 5: Install Vitest for testing**

Run:
```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

- [ ] **Step 6: Verify all packages installed**

Run:
```bash
npm ls --depth=0
```

Expected: All packages listed without errors.

- [ ] **Step 7: Commit dependencies**

```bash
git add package.json package-lock.json
git commit -m "chore: install frontend dependencies (antd, zustand, xterm, tailwindcss)"
```

---

### Task 3: Install Rust Dependencies

**Files:**
- Modify: `src-tauri/Cargo.toml`

- [ ] **Step 1: Add tauri-plugin-pty**

Run:
```bash
cd D:/Code/AICoder/src-tauri
cargo add tauri-plugin-pty
```

- [ ] **Step 2: Add rusqlite with bundled SQLite**

Run:
```bash
cargo add rusqlite --features bundled
```

- [ ] **Step 3: Add utility crates**

Run:
```bash
cargo add serde --features derive
cargo add serde_json
cargo add uuid --features v4
cargo add chrono --features serde
```

- [ ] **Step 4: Verify Cargo.toml**

Open `src-tauri/Cargo.toml` and confirm the `[dependencies]` section includes:
```toml
[dependencies]
tauri = { version = "2", features = ["tray-icon"] }
tauri-plugin-pty = "..."
rusqlite = { version = "...", features = ["bundled"] }
serde = { version = "...", features = ["derive"] }
serde_json = "..."
uuid = { version = "...", features = ["v4"] }
chrono = { version = "...", features = ["serde"] }
```

- [ ] **Step 5: Verify Rust compilation**

Run:
```bash
cd D:/Code/AICoder/src-tauri
cargo check
```

Expected: Compiles without errors (warnings OK).

- [ ] **Step 6: Commit**

```bash
git add src-tauri/Cargo.toml src-tauri/Cargo.lock
git commit -m "chore: add Rust dependencies (tauri-plugin-pty, rusqlite, serde, uuid, chrono)"
```

---

### Task 4: Configure Vite + TailwindCSS + Ant Design

**Files:**
- Modify: `vite.config.ts`
- Modify: `src/styles/globals.css` (or `src/index.css`)
- Modify: `src/main.tsx`

- [ ] **Step 1: Configure Vite with TailwindCSS 4 plugin**

Write `vite.config.ts`:
```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const host = process.env.TAURI_DEV_HOST;

export default defineConfig(async () => ({
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
}));
```

- [ ] **Step 2: Set up global CSS with TailwindCSS 4 import**

Write `src/styles/globals.css`:
```css
@import "tailwindcss";

/* Ant Design + xterm.js global overrides */
body {
  margin: 0;
  padding: 0;
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

/* Prevent text selection in UI chrome */
.no-select {
  user-select: none;
  -webkit-user-select: none;
}

/* xterm.js container fill */
.xterm-container {
  width: 100%;
  height: 100%;
}

.xterm-container .xterm {
  height: 100%;
  padding: 4px;
}
```

- [ ] **Step 3: Update main.tsx with Ant Design ConfigProvider**

Write `src/main.tsx`:
```typescript
import React from "react";
import ReactDOM from "react-dom/client";
import { ConfigProvider } from "antd";
import zhCN from "antd/locale/zh_CN";
import App from "./App";
import "./styles/globals.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ConfigProvider locale={zhCN}>
      <App />
    </ConfigProvider>
  </React.StrictMode>
);
```

- [ ] **Step 4: Verify dev server starts with new config**

Run:
```bash
cd D:/Code/AICoder
npm run tauri dev
```

Expected: Window opens, no CSS errors in console. Tailwind utility classes work.

- [ ] **Step 5: Commit**

```bash
git add vite.config.ts src/styles/globals.css src/main.tsx
git commit -m "feat: configure TailwindCSS 4 + Ant Design + Vite"
```

---

### Task 5: Create Directory Structure

**Files:**
- Create: All feature directories and placeholder files

- [ ] **Step 1: Create feature directory structure**

Run:
```bash
cd D:/Code/AICoder

# Frontend feature directories
mkdir -p src/features/terminal/components
mkdir -p src/features/terminal/hooks
mkdir -p src/features/session/components
mkdir -p src/features/session/hooks
mkdir -p src/features/snippet/components
mkdir -p src/features/settings/components
mkdir -p src/components
mkdir -p src/stores
mkdir -p src/styles

# Rust backend directories
mkdir -p src-tauri/src/commands
mkdir -p src-tauri/src/db
mkdir -p src-tauri/src/models
mkdir -p src-tauri/src/pty
```

- [ ] **Step 2: Create Rust module placeholder files**

These empty `mod.rs` files establish the module structure for Phase 2.

Write `src-tauri/src/commands/mod.rs`:
```rust
// Session, terminal, config, snippet commands
// Each module will be implemented in Phase 2
```

Write `src-tauri/src/db/mod.rs`:
```rust
// SQLite connection, migrations, repository
// Will be implemented in Phase 2
```

Write `src-tauri/src/models/mod.rs`:
```rust
// Data models: Session, Snippet, Config
// Will be implemented in Phase 2
```

Write `src-tauri/src/pty/mod.rs`:
```rust
// PTY management: spawn, write, resize, kill
// Will be implemented in Phase 2
```

- [ ] **Step 3: Create frontend feature placeholder stores**

Write `src/features/terminal/store.ts`:
```typescript
// Terminal feature store - Phase 3
```

Write `src/features/session/store.ts`:
```typescript
// Session feature store - Phase 3
```

Write `src/features/snippet/store.ts`:
```typescript
// Snippet feature store - Phase 3
```

Write `src/features/settings/store.ts`:
```typescript
// Settings feature store - Phase 3
```

- [ ] **Step 4: Create a minimal App.tsx shell**

Write `src/App.tsx`:
```typescript
import { Layout, Typography } from "antd";

const { Sider, Content } = Layout;

function App() {
  return (
    <Layout className="h-screen">
      <Sider width={260} className="bg-white dark:bg-gray-900 border-r">
        <div className="p-4">
          <Typography.Title level={4} className="!mb-0">
            CodePilot
          </Typography.Title>
        </div>
      </Sider>
      <Layout>
        <Content className="flex items-center justify-center">
          <Typography.Text type="secondary">
            Select or create a session to begin
          </Typography.Text>
        </Content>
      </Layout>
    </Layout>
  );
}

export default App;
```

- [ ] **Step 5: Verify the app runs with new structure**

Run:
```bash
cd D:/Code/AICoder
npm run tauri dev
```

Expected: Window shows a sidebar with "CodePilot" title and a center message "Select or create a session to begin".

- [ ] **Step 6: Commit directory structure**

```bash
git add .
git commit -m "feat: create feature-module directory structure with shell UI"
```

---

### Task 6: Configure Tauri Permissions & App Metadata

**Files:**
- Modify: `src-tauri/tauri.conf.json`
- Modify: `src-tauri/capabilities/default.json`

- [ ] **Step 1: Update tauri.conf.json with CodePilot metadata**

Key fields to update in `src-tauri/tauri.conf.json`:
```json
{
  "productName": "CodePilot",
  "version": "0.1.0",
  "identifier": "com.codepilot.app",
  "build": {
    "beforeDevCommand": "npm run dev",
    "devUrl": "http://localhost:1420",
    "beforeBuildCommand": "npm run build",
    "frontendDist": "../dist"
  },
  "app": {
    "withGlobalTauri": true,
    "windows": [
      {
        "title": "CodePilot",
        "width": 1200,
        "height": 800,
        "minWidth": 800,
        "minHeight": 600,
        "resizable": true,
        "fullscreen": false
      }
    ],
    "trayIcon": {
      "iconPath": "icons/icon.png",
      "iconAsTemplate": true
    }
  }
}
```

- [ ] **Step 2: Update capabilities to allow PTY and shell commands**

Write `src-tauri/capabilities/default.json`:
```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "description": "Capability for the main window",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "shell:allow-open",
    "dialog:default"
  ]
}
```

> Note: PTY plugin permissions will be added in Phase 2 when we integrate tauri-plugin-pty.

- [ ] **Step 3: Verify app still runs**

Run:
```bash
cd D:/Code/AICoder
npm run tauri dev
```

Expected: Window title shows "CodePilot", size is 1200x800.

- [ ] **Step 4: Commit**

```bash
git add src-tauri/tauri.conf.json src-tauri/capabilities/default.json
git commit -m "feat: configure Tauri app metadata and permissions for CodePilot"
```

---

## Phase 1 Completion Checklist

- [ ] Tauri 2.x project scaffolded and running
- [ ] Frontend deps: antd, zustand, @xterm/xterm, tailwindcss, tauri-pty
- [ ] Rust deps: tauri-plugin-pty, rusqlite (bundled), serde, uuid, chrono
- [ ] Vite + TailwindCSS 4 + Ant Design configured
- [ ] Feature-module directory structure created
- [ ] Minimal App shell renders sidebar + content area
- [ ] Tauri config has CodePilot metadata and window size
- [ ] All changes committed to git

**Next Phase:** `plan-phase2-rust-backend.md` — SQLite data layer, models, CRUD commands, PTY integration
