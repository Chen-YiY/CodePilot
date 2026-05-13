import { create } from 'zustand';

interface PtyHandle {
  write: (data: string) => void;
  resize: (cols: number, rows: number) => void;
  kill: () => void;
}

interface TerminalState {
  terminals: Record<string, PtyHandle>;
  registerTerminal: (sessionId: string, pty: PtyHandle) => void;
  unregisterTerminal: (sessionId: string) => void;
  getTerminal: (sessionId: string) => PtyHandle | undefined;
}

export const useTerminalStore = create<TerminalState>((set, get) => ({
  terminals: {},
  registerTerminal: (sessionId, pty) => {
    set((state) => ({ terminals: { ...state.terminals, [sessionId]: pty } }));
  },
  unregisterTerminal: (sessionId) => {
    const pty = get().terminals[sessionId];
    if (pty) {
      try {
        pty.kill();
      } catch {
        /* already dead */
      }
    }
    set((state) => {
      const rest = { ...state.terminals };
      delete rest[sessionId];
      return { terminals: rest };
    });
  },
  getTerminal: (sessionId) => get().terminals[sessionId],
}));
