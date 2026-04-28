import {
  FolderOutlined,
  CodeOutlined,
  LinkOutlined,
} from '@ant-design/icons';
import { useAppStore } from '../../../stores/appStore';
import { useSessionStore } from '../../session/store';
import { useTerminalStore } from '../store';

export function TerminalStatusBar() {
  const activeId = useAppStore((s) => s.activeSessionId);
  const sessions = useSessionStore((s) => s.sessions);
  const terminals = useTerminalStore((s) => s.terminals);
  const active = sessions.find((s) => s.id === activeId);

  if (!active) return <span>无活动会话</span>;

  const isConnected = terminals.has(active.id);

  return (
    <>
      {active.project_path && (
        <span className="inline-flex items-center gap-1 mr-4">
          <FolderOutlined />
          <span className="max-w-[300px] truncate">{active.project_path}</span>
        </span>
      )}
      <span className="inline-flex items-center gap-1 mr-4">
        <CodeOutlined />
        <span>{active.shell || 'PowerShell'}</span>
      </span>
      <span className="inline-flex items-center gap-1">
        <LinkOutlined className={isConnected ? 'text-green-500' : 'text-gray-400'} />
        <span className={isConnected ? 'text-green-600' : 'text-gray-400'}>
          {isConnected ? '已连接' : '未连接'}
        </span>
      </span>
    </>
  );
}
