# CodePilot

<p align="center">
  <strong>一个基于 Claude Code 的桌面会话管理工具</strong><br>
  <span>用 Tauri 2.x 构建，集终端、会话管理、代码片段于一体</span>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Tauri-2.x-blue?logo=tauri" alt="Tauri" />
  <img src="https://img.shields.io/badge/React-19-61dafb?logo=react" alt="React" />
  <img src="https://img.shields.io/badge/Rust-1.85+-orange?logo=rust" alt="Rust" />
  <img src="https://img.shields.io/badge/TypeScript-6-blue?logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/License-MIT-green" alt="License" />
</p>

---

[English](#english) | **中文**

## 功能特性

- **终端管理** — 基于 xterm.js 6 的全功能终端模拟，支持多标签、拖拽排序、自动适配窗口大小
- **会话管理** — 创建/克隆/收藏会话，按项目路径自动分组，支持搜索过滤
- **代码片段** — 保存常用 Prompt 和代码片段，一键发送到活动终端
- **主题系统** — 浅色/深色/跟随系统三种模式，终端使用 VS Code 风格配色
- **系统托盘** — 关闭窗口最小化到托盘，双击恢复，右键菜单快捷操作
- **快捷键** — `Ctrl+N` 新建会话 / `Ctrl+W` 关闭标签 / `Ctrl+B` 切换侧边栏
- **可拖拽侧边栏** — 支持拖拽调整宽度（200–480px）

## 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 框架 | Tauri 2.x | Rust + WebView，轻量高性能桌面应用 |
| 前端 | React 19 + TypeScript 6 | 组件化 UI |
| UI 库 | Ant Design 6 | 企业级组件库 |
| 样式 | TailwindCSS 4 | CSS-first 原子化框架 |
| 状态管理 | Zustand 5 | 轻量级 React Store |
| 终端 | xterm.js 6 + tauri-plugin-pty | 全功能终端模拟 + PTY 进程管理 |
| 数据库 | SQLite (rusqlite bundled) | Rust 侧嵌入式存储 |
| 拖拽 | @dnd-kit | 终端标签拖拽排序 |

## 项目结构

```
D:/Code/AICoder/
├── src-tauri/                     # Rust 后端
│   ├── src/
│   │   ├── commands/              # Tauri Commands (session/snippet/config CRUD)
│   │   ├── db/                    # SQLite 连接、迁移、WAL 模式
│   │   ├── models/                # 数据模型 (Session, Snippet)
│   │   ├── tray.rs                # 系统托盘
│   │   └── lib.rs                 # 入口：注册插件和命令
│   └── Cargo.toml
├── src/                           # React 前端
│   ├── features/
│   │   ├── terminal/              # 终端功能 (xterm + PTY hooks)
│   │   ├── session/               # 会话管理 (侧边栏、卡片、新建对话框)
│   │   ├── snippet/               # 代码片段 (CRUD 列表)
│   │   └── settings/              # 主题系统 (Zustand + ConfigProvider)
│   ├── components/                # 布局组件 (AppLayout, StatusBar)
│   ├── stores/                    # 全局状态 (appStore)
│   ├── styles/                    # Design Token + TailwindCSS
│   ├── App.tsx                    # 应用入口
│   └── main.tsx                   # 主题感知 ConfigProvider
├── docs/                          # 设计文档和计划
└── package.json
```

## 快速开始

### 环境要求

- [Node.js](https://nodejs.org/) >= 20
- [Rust](https://rustup.rs/) >= 1.85
- [VS 2022 Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (Windows, 含 C++ 桌面开发工作负载)

### 安装依赖

```bash
# 前端
npm install

# Rust (自动安装，首次 cargo check/build 时下载)
```

### 开发模式

```bash
npm run tauri dev
```

启动后自动打开 Vite 开发服务器 (localhost:1420) 和 Tauri 窗口，支持前端热更新。

### 构建安装包

```bash
npm run tauri build
```

输出文件：
- **安装包**: `src-tauri/target/release/bundle/nsis/CodePilot_0.1.0_x64-setup.exe` (~3.6 MB)
- **免安装版**: `src-tauri/target/release/codepilot.exe` (~14 MB)

## 架构设计

### 数据流

```
React (Zustand Store)
  ↕ invoke() / Tauri Commands
Rust (SQLite + PTY)
  ↕
System (Shell Process / File System)
```

### Design Token 体系

CSS 变量三层架构，支持浅色/深色主题切换：

```
Primitive (--cp-gray-900) → Semantic (--cp-text-primary) → Component
```

### 状态管理

每个功能模块独立 Zustand Store：
- `useAppStore` — 全局 UI 状态（活动会话、侧边栏）
- `useSessionStore` — 会话 CRUD
- `useTerminalStore` — PTY 注册表
- `useSnippetStore` — 片段 CRUD
- `useSettingsStore` — 主题和配置

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Ctrl+N` | 新建会话 |
| `Ctrl+W` | 关闭当前标签 |
| `Ctrl+B` | 切换侧边栏 |

## 开发路线

- [x] Phase 1: 项目脚手架和依赖配置
- [x] Phase 2: Rust 后端 (SQLite + CRUD Commands + PTY)
- [x] Phase 3: 前端 Shell (布局 + 主题 + 系统托盘)
- [x] Phase 4: 功能模块 (终端 + 会话 + 片段)
- [x] UI/UX 改进 (加载状态、操作反馈、拖拽排序、Design Token)
- [ ] 设置面板（关闭行为、默认 Shell、字体大小）
- [ ] 会话持久化和恢复（重启后自动恢复）
- [ ] 自动更新 (tauri-plugin-updater)
- [ ] 国际化 (i18n)

## 许可证

MIT License

---

<a id="english"></a>

# CodePilot

<p align="center">
  <strong>A desktop session manager for Claude Code</strong><br>
  <span>Built with Tauri 2.x — terminal, session management, and code snippets in one app</span>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Tauri-2.x-blue?logo=tauri" alt="Tauri" />
  <img src="https://img.shields.io/badge/React-19-61dafb?logo=react" alt="React" />
  <img src="https://img.shields.io/badge/Rust-1.85+-orange?logo=rust" alt="Rust" />
  <img src="https://img.shields.io/badge/TypeScript-6-blue?logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/License-MIT-green" alt="License" />
</p>

---

**English** | [中文](#)

## Features

- **Terminal Management** — Full-featured terminal emulation via xterm.js 6 with multi-tab support, drag-to-reorder, and auto-fit
- **Session Management** — Create/clone/favorite sessions, auto-grouped by project path, with search filtering
- **Code Snippets** — Save reusable prompts and code snippets, send to active terminal with one click
- **Theme System** — Light/dark/system modes with VS Code-style terminal color schemes
- **System Tray** — Close to tray, double-click to restore, right-click context menu
- **Keyboard Shortcuts** — `Ctrl+N` new session / `Ctrl+W` close tab / `Ctrl+B` toggle sidebar
- **Resizable Sidebar** — Drag to adjust sidebar width (200–480px)

## Tech Stack

| Layer | Technology | Description |
|-------|-----------|-------------|
| Framework | Tauri 2.x | Rust + WebView for lightweight desktop apps |
| Frontend | React 19 + TypeScript 6 | Component-based UI |
| UI Library | Ant Design 6 | Enterprise-grade component library |
| Styling | TailwindCSS 4 | CSS-first atomic framework |
| State | Zustand 5 | Lightweight React stores |
| Terminal | xterm.js 6 + tauri-plugin-pty | Terminal emulation + PTY process management |
| Database | SQLite (rusqlite bundled) | Embedded storage on the Rust side |
| Drag & Drop | @dnd-kit | Terminal tab drag-to-reorder |

## Project Structure

```
D:/Code/AICoder/
├── src-tauri/                     # Rust backend
│   ├── src/
│   │   ├── commands/              # Tauri Commands (session/snippet/config CRUD)
│   │   ├── db/                    # SQLite connection, migrations, WAL mode
│   │   ├── models/                # Data models (Session, Snippet)
│   │   ├── tray.rs                # System tray
│   │   └── lib.rs                 # Entry: plugin and command registration
│   └── Cargo.toml
├── src/                           # React frontend
│   ├── features/
│   │   ├── terminal/              # Terminal feature (xterm + PTY hooks)
│   │   ├── session/               # Session management (sidebar, cards, dialog)
│   │   ├── snippet/               # Code snippets (CRUD list)
│   │   └── settings/              # Theme system (Zustand + ConfigProvider)
│   ├── components/                # Layout components (AppLayout, StatusBar)
│   ├── stores/                    # Global state (appStore)
│   ├── styles/                    # Design Tokens + TailwindCSS
│   ├── App.tsx                    # App entry point
│   └── main.tsx                   # Theme-aware ConfigProvider
├── docs/                          # Design docs and plans
└── package.json
```

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) >= 20
- [Rust](https://rustup.rs/) >= 1.85
- [VS 2022 Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (Windows, with C++ Desktop workload)

### Install Dependencies

```bash
# Frontend
npm install

# Rust (installed automatically on first cargo check/build)
```

### Development

```bash
npm run tauri dev
```

Starts the Vite dev server (localhost:1420) and opens a Tauri window with hot module replacement.

### Build Installer

```bash
npm run tauri build
```

Output:
- **Installer**: `src-tauri/target/release/bundle/nsis/CodePilot_0.1.0_x64-setup.exe` (~3.6 MB)
- **Standalone**: `src-tauri/target/release/codepilot.exe` (~14 MB)

## Architecture

### Data Flow

```
React (Zustand Store)
  ↕ invoke() / Tauri Commands
Rust (SQLite + PTY)
  ↕
System (Shell Process / File System)
```

### Design Token System

Three-layer CSS variable architecture with light/dark theme switching:

```
Primitive (--cp-gray-900) → Semantic (--cp-text-primary) → Component
```

### State Management

Independent Zustand stores per feature module:
- `useAppStore` — Global UI state (active session, sidebar)
- `useSessionStore` — Session CRUD
- `useTerminalStore` — PTY registry
- `useSnippetStore` — Snippet CRUD
- `useSettingsStore` — Theme and configuration

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+N` | New session |
| `Ctrl+W` | Close current tab |
| `Ctrl+B` | Toggle sidebar |

## Roadmap

- [x] Phase 1: Project scaffold and dependency setup
- [x] Phase 2: Rust backend (SQLite + CRUD commands + PTY)
- [x] Phase 3: Frontend shell (layout + theme + system tray)
- [x] Phase 4: Feature modules (terminal + session + snippets)
- [x] UI/UX improvements (loading states, feedback, drag-sort, design tokens)
- [ ] Settings panel (close behavior, default shell, font size)
- [ ] Session persistence and restore (auto-restore after restart)
- [ ] Auto-update (tauri-plugin-updater)
- [ ] Internationalization (i18n)

## License

MIT License
