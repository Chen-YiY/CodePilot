import { useAppStore } from '../../../stores/appStore';
import { useSessionStore } from '../../session/store';

export function TerminalStatusBar() {
  const activeId = useAppStore((s) => s.activeSessionId);
  const sessions = useSessionStore((s) => s.sessions);
  const active = sessions.find((s) => s.id === activeId);
  if (!active) return <span>无活动会话</span>;
  return (
    <>
      {active.project_path && <span className="mr-4">{active.project_path}</span>}
      <span className="mr-4">Shell: {active.shell || 'PowerShell'}</span>
      <span>已连接</span>
    </>
  );
}
