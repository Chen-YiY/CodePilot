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

  useEffect(() => {
    if (!containerRef.current) return;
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

    const shellCmd = shell || 'powershell.exe';
    const pty = spawn(shellCmd, [], { cols: term.cols, rows: term.rows, cwd: cwd || undefined });
    ptyRef.current = pty;
    pty.onData((data: Uint8Array) => term.write(new TextDecoder().decode(data)));
    term.onData((data: string) => pty.write(data));

    registerTerminal(sessionId, {
      write: (data: string) => pty.write(data),
      resize: (cols: number, rows: number) => pty.resize(cols, rows),
      kill: () => { /* pty cleanup handled by tauri-pty */ },
    });

    const handleResize = () => { fitAddon.fit(); pty.resize(term.cols, term.rows); };
    window.addEventListener('resize', handleResize);

    if (cliArgs) { pty.write(`claude ${cliArgs}\n`); }
    onReady?.();

    return () => {
      window.removeEventListener('resize', handleResize);
      unregisterTerminal(sessionId);
      term.dispose();
    };
  }, [sessionId]);

  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.theme = terminalTheme;
    }
  }, [terminalTheme]);

  const focusTerminal = useCallback(() => { termRef.current?.focus(); }, []);
  return { focusTerminal };
}
