import { useAppStore } from '../stores/appStore';

export function StatusBar() {
  const activeId = useAppStore((s) => s.activeSessionId);
  return <span>{activeId ? 'Session active' : 'No active session'}</span>;
}
