# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 构建与开发命令

```bash
# 开发模式（启动 Vite 开发服务器 + Tauri 窗口，支持前端热更新）
npm run tauri dev

# 仅前端（不启动 Tauri 窗口，仅 Vite 在 localhost:1420）
npm run dev

# 代码检查
npm run lint

# 构建生产安装包（NSIS .exe）
npm run tauri build

# TypeScript 类型检查（npm run build 内部调用）
tsc -b

# Rust 测试
cd src-tauri && cargo test
```

前端测试尚未配置（vitest 是 devDependency 但无测试脚本）。

## 架构概览

**Tauri 2.x 桌面应用** — Rust 后端 + React 19 前端，通过 Tauri `invoke()` IPC 通信。

### 数据流

```
React 组件
  → Zustand store action (invoke<TauriCommand>)
    → Rust #[tauri::command] fn (接收 State<DbState>)
      → SQLite (rusqlite, WAL 模式, bundled 编译)
        → 返回 Result<T, String> 回前端
```

### 前端 (`src/`)

基于 feature 的架构，每个 feature 独立拥有 components、hooks 和 Zustand store：

- `features/session/` — 会话 CRUD、侧边栏卡片、新建会话对话框
- `features/terminal/` — xterm.js 集成、PTY 生命周期、标签页管理
- `features/snippet/` — 可复用的代码/Prompt 片段
- `features/settings/` — 主题（浅色/深色/跟随系统）、配置持久化

全局 store 在 `stores/`：`useAppStore`（活动会话、侧边栏状态）。

**Zustand 模式**：Store 直接调用 `invoke<T>('command_name', { args })`。`invoke` 来自 `@tauri-apps/api/core`。使用 Antd `message` 做 success/error 用户反馈。

**主题**：`main.tsx` 用 Antd `ConfigProvider` 包裹，使用 `zhCN` locale。`ThemedApp` 读取 `useSettingsStore.theme`，应用 `darkAlgorithm`/`defaultAlgorithm`。`useTerminalTheme` hook 为 xterm.js 提供 VS Code 风格配色。

**Design Token**（`styles/globals.css`）：三层 CSS 变量体系：
```
Primitive (--cp-gray-900) → Semantic (--cp-text-primary) → 组件使用
```
深色模式通过 `.dark` class 覆盖语义 token。组件样式应引用语义 token，不直接引用 primitive。

### 后端 (`src-tauri/src/`)

- `lib.rs` — 应用入口：注册插件（pty、dialog、shell）、初始化 SQLite、执行迁移、种子默认配置、设置托盘、注册所有命令、处理窗口关闭最小化到托盘
- `commands/` — `session.rs`、`snippet.rs`、`config.rs` — Tauri commands，均以 `State<DbState>` 为首参，返回 `Result<T, String>`
- `db/connection.rs` — `DbState` 封装 `Mutex<Connection>`，由 Tauri 状态系统管理（`app.manage()`）
- `db/migrations.rs` — 原生 SQL `CREATE TABLE IF NOT EXISTS`，表：`sessions`、`snippets`、`settings`，含基础 Rust 测试
- `models/` — Serde 结构体：`Session`、`CreateSessionInput`、`UpdateSessionInput`、`Snippet` 等
- `tray.rs` — 系统托盘，含「Show」和「Quit」菜单项，双击恢复窗口

### 终端集成

`usePty` hook（`features/terminal/hooks/usePty.ts`）编排完整生命周期：
1. 创建 `Terminal`（xterm.js），加载 `FitAddon`、`WebLinksAddon`、`SerializeAddon`
2. 通过 `tauri-pty` 的 `spawn(shellCmd, [], { cols, rows, cwd })` 启动 PTY 进程
3. 数据桥接：`pty.onData → term.write` 和 `term.onData → pty.write`
4. 在 `useTerminalStore` 注册 handle，支持外部 write/resize/kill
5. 若提供 `cliArgs`，自动向 PTY 发送 `claude ${cliArgs}\n`

默认 shell：`powershell.exe`。

### 窗口行为

`tauri.conf.json` 设置 `withGlobalTauri: true`（Tauri API 可通过 `window.__TAURI__` 访问）。关闭按钮最小化到托盘（在 `lib.rs` 的 `on_window_event` 中处理）。托盘图标使用 `with_id("main-tray")` 匹配配置中声明的托盘。

## 关键约定

- **Zustand store** 使用 `create<State>((set, get) => ({ ... }))` 模式，异步 action 调用 `invoke()` 后 `set()`
- **Rust command** 使用 `State<DbState>` 注入，数据库访问：`let conn = db.conn.lock().map_err(|e| e.to_string())?`
- **Model 字段** 使用 snake_case（匹配 SQLite 列名），前端 Session interface 与 Rust struct 完全对应
- **CSS**：使用 `globals.css` 中的 `--cp-*` 语义 token，TailwindCSS 4 通过 `@tailwindcss/vite` 插件集成
- **Antd 6**：使用 `destroyOnHidden`（不用已废弃的 `destroyOnClose`），列表优先使用原生 `<div>` 而非 Antd `<List>`
- **打包目标**：仅 NSIS（`tauri.conf.json` 中 `"targets": ["nsis"]`）
- **侧边栏**：可拖拽调整宽度 200–480px，默认 280px，拖拽 handle 在 `AppLayout.tsx`

## 环境要求

- Node.js >= 20
- Rust >= 1.85
- VS 2022 Build Tools（Windows，含 C++ 桌面开发工作负载）
- Vite 开发服务器端口：1420（strict）
