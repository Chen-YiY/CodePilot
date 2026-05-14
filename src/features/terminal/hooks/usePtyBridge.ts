import { useRef, useEffect } from 'react';
import type { RefObject } from 'react';
import type { Terminal } from '@xterm/xterm';
import type { FitAddon } from '@xterm/addon-fit';
import { spawn } from 'tauri-pty';
import { useTerminalStore } from '../store';
import { useSessionStore } from '../../session/store';

/** PTY 写入函数类型 */
type PtyWriteFn = (data: string) => void;

/** 从 spawn 返回的 PTY 对象类型 */
type PtyInstance = ReturnType<typeof spawn>;

/** PTY 数据统一转字符串 */
function ptyDataToString(data: unknown): string {
  if (typeof data === 'string') return data;
  if (data instanceof Uint8Array) return new TextDecoder().decode(data);
  if (ArrayBuffer.isView(data)) return new TextDecoder().decode(data);
  if (data instanceof ArrayBuffer) return new TextDecoder().decode(data);
  if (Array.isArray(data)) return new TextDecoder().decode(new Uint8Array(data));
  return String(data);
}

interface PtyBridgeParams {
  sessionId: string;
  termRef: RefObject<Terminal | null>;
  fitAddonRef: RefObject<FitAddon | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  onError: (msg: string) => void;
  active: boolean;
}

/**
 * 管理 PTY 生命周期：spawn、数据桥接、resize、Claude CLI 自动启动和 handle 注册。
 *
 * @returns ptyWriteRef - 暴露给外部（如剪贴板）的写入函数 ref
 */
export function usePtyBridge({
  sessionId,
  termRef,
  fitAddonRef,
  containerRef,
  onError,
  active,
}: PtyBridgeParams): RefObject<PtyWriteFn | null> {
  const ptyWriteRef = useRef<PtyWriteFn | null>(null);
  const registerTerminal = useTerminalStore((s) => s.registerTerminal);
  const unregisterTerminal = useTerminalStore((s) => s.unregisterTerminal);

  useEffect(() => {
    const term = termRef.current;
    const fitAddon = fitAddonRef.current;
    const el = containerRef.current;
    if (!term || !fitAddon || !el) return;

    let disposed = false;
    let pty: PtyInstance | null = null;
    let noDataTimeout: ReturnType<typeof setTimeout> | null = null;
    let termDataDisposable: { dispose: () => void } | null = null;

    // 获取会话配置（effect 内读取，保证最新值）
    const sessions = useSessionStore.getState().sessions;
    const session = sessions.find((s) => s.id === sessionId);
    const shellCmd = session?.shell || 'powershell.exe';
    const cwd = session?.project_path || undefined;

    // ---- resize 处理 ----
    const onResize = () => {
      const t = termRef.current;
      const f = fitAddonRef.current;
      if (!t || !f || !pty) return;
      try {
        f.fit();
        pty.resize(t.cols, t.rows);
      } catch {
        /* 忽略 resize 错误 */
      }
    };

    // ---- PTY 初始化 ----
    try {
      pty = spawn(shellCmd, [], { cols: term.cols, rows: term.rows, cwd });
    } catch (e) {
      onError(`PTY spawn 失败: ${String(e)}`);
      term.writeln(`\x1b[31mPTY spawn 失败: ${e}\x1b[0m`);
      return;
    }

    // PTY 初始化错误处理（tauri-pty 的 _init Promise）
    const ptyWithInit = pty as PtyInstance & { _init?: Promise<void> };
    if (ptyWithInit._init) {
      ptyWithInit._init.catch((e: unknown) => {
        if (!disposed) {
          const msg = `PTY 初始化失败: ${String(e)}`;
          onError(msg);
          term.writeln(`\x1b[31m${msg}\x1b[0m`);
        }
      });
    }

    // 暴露写入函数
    ptyWriteRef.current = (data: string) => {
      try {
        pty?.write(data);
      } catch {
        /* 忽略 */
      }
    };

    // 5 秒无数据超时提示
    let gotData = false;
    noDataTimeout = setTimeout(() => {
      if (!gotData && !disposed) {
        const msg = `PTY 5秒无数据 (shell=${shellCmd}, cwd=${cwd || '默认'})`;
        onError(msg);
        term.writeln(`\x1b[33m${msg}\x1b[0m`);
      }
    }, 5000);

    // ---- 数据桥接：PTY → Terminal ----
    let cliSent = false;
    pty.onData((data: unknown) => {
      try {
        if (!gotData) {
          gotData = true;
          if (noDataTimeout) {
            clearTimeout(noDataTimeout);
            noDataTimeout = null;
          }
          onError(''); // 清除调试信息
        }
        term.write(ptyDataToString(data));

        // Claude CLI 自动启动（首次收到数据后）
        if (!cliSent) {
          cliSent = true;
          const userArgs = session?.cli_args ? ` ${session.cli_args}` : '';
          const claudeSessionId = session?.pty_id;

          if (claudeSessionId) {
            // 已有 session ID，恢复会话
            setTimeout(() => {
              if (!disposed && pty) pty.write(`claude${userArgs} --resume ${claudeSessionId}\r`);
            }, 1500);
          } else {
            // 新会话
            setTimeout(() => {
              if (!disposed && pty) pty.write(`claude${userArgs} --session-id ${sessionId}\r`);
            }, 1500);
            // 保存 session ID 作为 pty_id
            useSessionStore.getState().updateSession(sessionId, { pty_id: sessionId });
          }
        }
      } catch (e) {
        console.error('PTY onData 错误:', e);
        if (!gotData) onError(`数据解析失败: ${String(e)}`);
      }
    });

    // ---- PTY 退出事件 ----
    pty.onExit(({ exitCode }) => {
      if (noDataTimeout) {
        clearTimeout(noDataTimeout);
        noDataTimeout = null;
      }
      if (!disposed) onError(`进程已退出 (code=${exitCode})`);
    });

    // ---- 数据桥接：Terminal → PTY ----
    termDataDisposable = term.onData((data: string) => {
      try {
        pty?.write(data);
      } catch {
        /* 忽略 */
      }
    });

    // ---- 注册到 terminal store ----
    registerTerminal(sessionId, {
      write: (d: string) => {
        try {
          pty?.write(d);
        } catch {
          /* PTY 已关闭 */
        }
      },
      resize: (c: number, r: number) => {
        try {
          pty?.resize(c, r);
        } catch {
          /* PTY 已关闭 */
        }
      },
      kill: () => {
        try {
          pty?.kill();
        } catch {
          /* PTY 已关闭 */
        }
      },
    });

    window.addEventListener('resize', onResize);

    // ResizeObserver：容器尺寸变化时同步 PTY 尺寸
    let resizeRaf = 0;
    const resizeObserver = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => onResize());
    });
    resizeObserver.observe(el);

    // ---- cleanup ----
    return () => {
      disposed = true;
      if (noDataTimeout) {
        clearTimeout(noDataTimeout);
        noDataTimeout = null;
      }
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(resizeRaf);
      resizeObserver.disconnect();
      if (pty) {
        try {
          pty.kill();
        } catch {
          /* 忽略 */
        }
      }
      unregisterTerminal(sessionId);
      if (termDataDisposable) {
        try {
          termDataDisposable.dispose();
        } catch {
          /* 忽略 */
        }
      }
      ptyWriteRef.current = null;
    };
  }, [
    sessionId,
    termRef,
    fitAddonRef,
    containerRef,
    onError,
    registerTerminal,
    unregisterTerminal,
  ]);

  // 终端变为可见时，同步 PTY 尺寸（fit 由 useTerminalInstance 负责）
  useEffect(() => {
    if (!active) return;
    // 延迟一帧等 useTerminalInstance 的 fit 完成
    const raf = requestAnimationFrame(() => {
      const term = termRef.current;
      if (!term) return;
      try {
        const handle = useTerminalStore.getState().getTerminal(sessionId);
        if (handle) handle.resize(term.cols, term.rows);
      } catch {
        /* 忽略 */
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [active, termRef, sessionId]);

  return ptyWriteRef;
}
