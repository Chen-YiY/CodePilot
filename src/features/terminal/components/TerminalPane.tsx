import { useRef, useEffect } from 'react';
import { usePty } from '../hooks/usePty';
import { useAppStore } from '../../../stores/appStore';
import { useSessionStore } from '../../session/store';

export function TerminalPane() {
  const activeSessionId = useAppStore((s) => s.activeSessionId);
  const sessions = useSessionStore((s) => s.sessions);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeSession = sessions.find((s) => s.id === activeSessionId);

  const { focusTerminal } = usePty({
    sessionId: activeSessionId || '',
    containerRef,
    cwd: activeSession?.project_path || undefined,
    shell: activeSession?.shell || undefined,
    cliArgs: activeSession?.cli_args || undefined,
  });

  useEffect(() => { if (activeSessionId) { setTimeout(focusTerminal, 100); } }, [activeSessionId, focusTerminal]);

  if (!activeSessionId) {
    return <div className="flex items-center justify-center h-full text-gray-400">选择或创建会话以开始</div>;
  }
  return <div ref={containerRef} className="w-full h-full" />;
}
