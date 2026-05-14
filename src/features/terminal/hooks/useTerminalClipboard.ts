import { useEffect, type RefObject } from 'react';
import type { Terminal } from '@xterm/xterm';
import { writeText, readText } from '@tauri-apps/plugin-clipboard-manager';

/** PTY 写入函数类型 */
type PtyWriteFn = (data: string) => void;

/**
 * 处理终端剪贴板快捷键：
 * - Ctrl+C：有选区时复制，无选区时传递 SIGINT
 * - Ctrl+V：从系统剪贴板粘贴到 PTY
 * - 右键：复制选中文本
 *
 * @param termRef - Terminal 实例的 ref
 * @param ptyWriteFn - 向 PTY 写入数据的函数
 * @param containerRef - 终端容器 DOM（用于右键菜单）
 */
export function useTerminalClipboard(
  termRef: RefObject<Terminal | null>,
  ptyWriteFn: RefObject<PtyWriteFn | null>,
  containerRef: RefObject<HTMLDivElement | null>,
  activeSessionId: string | null,
): void {
  // 快捷键处理
  useEffect(() => {
    const term = termRef.current;
    if (!term) return;

    // attachCustomKeyEventHandler 返回 void，处理器在 terminal dispose 时自动清理
    term.attachCustomKeyEventHandler((e) => {

      // Ctrl+C：有选区时复制，无选区时正常 SIGINT
      if (e.type === 'keydown' && e.ctrlKey && !e.shiftKey && e.key === 'c') {
        const sel = term.getSelection();
        if (sel) {
          e.preventDefault();
          e.stopPropagation();
          writeText(sel).catch(() => {});
          term.clearSelection();
          return false;
        }
        return true;
      }

      // Ctrl+V：粘贴到 PTY
      if (e.type === 'keydown' && e.ctrlKey && !e.shiftKey && e.key === 'v') {
        e.preventDefault();
        e.stopPropagation();
        readText()
          .then((text) => {
            if (text && ptyWriteFn.current) {
              ptyWriteFn.current(text);
            }
          })
          .catch(() => {
            /* 忽略错误 */
          });
        return false;
      }

      return true;
    });
  }, [termRef, ptyWriteFn, activeSessionId]);

  // 右键复制
  useEffect(() => {
    const el = containerRef.current;
    const term = termRef.current;
    if (!el || !term) return;

    const handler = () => {
      const sel = term.getSelection();
      if (sel) writeText(sel);
    };
    el.addEventListener('contextmenu', handler);
    return () => el.removeEventListener('contextmenu', handler);
  }, [containerRef, termRef, activeSessionId]);
}
