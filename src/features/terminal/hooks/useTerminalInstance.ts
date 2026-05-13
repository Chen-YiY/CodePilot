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

/**
 * 创建并管理 xterm.js Terminal 实例。
 * 负责 addon 加载、主题应用和销毁。
 *
 * @param containerRef - 终端挂载的 DOM 容器（需要已经有非零尺寸）
 * @param activeSessionId - 当前活跃会话 ID，变化时重新创建 terminal
 * @returns terminal 和 addon 的 ref
 */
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

  // 创建 terminal 实例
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 字体/主题由下方 reactive effect 单独处理
  }, [activeSessionId, containerRef]);

  // 主题变更时同步更新（不重建 terminal）
  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.theme = terminalTheme;
    }
  }, [terminalTheme]);

  // 字体变更时同步更新（不重建 terminal）
  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.fontFamily = terminalFont;
      fitAddonRef.current?.fit();
    }
  }, [terminalFont]);

  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.fontSize = terminalFontSize;
      fitAddonRef.current?.fit();
    }
  }, [terminalFontSize]);

  return { termRef, fitAddonRef, serializeAddonRef };
}
