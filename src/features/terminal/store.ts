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
    set((state) => { const next = new Map(state.terminals); next.set(sessionId, pty); return { terminals: next }; });
  },
  unregisterTerminal: (sessionId) => {
    const pty = get().terminals.get(sessionId);
    if (pty) { try { pty.kill(); } catch { /* already dead */ } }
    set((state) => { const next = new Map(state.terminals); next.delete(sessionId); return { terminals: next }; });
  },
  getTerminal: (sessionId) => get().terminals.get(sessionId),
}));
