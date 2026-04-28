import { Tabs, Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useAppStore } from '../../../stores/appStore';
import { useSessionStore } from '../../session/store';

interface TerminalTabsProps { onNewSession: () => void; }

export function TerminalTabs({ onNewSession }: TerminalTabsProps) {
  const { activeSessionId, setActiveSession } = useAppStore();
  const sessions = useSessionStore((s) => s.sessions);
  const items = sessions.map((s) => ({
    key: s.id,
    label: <span className="max-w-[120px] truncate inline-block">{s.is_favorite && <span className="text-yellow-400 mr-1">★</span>}{s.title}</span>,
    closable: false,
  }));

  return (
    <div className="flex items-center bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-1">
      <Tabs activeKey={activeSessionId || undefined} onChange={(key) => setActiveSession(key)} items={items} size="small" className="!mb-0 flex-1 terminal-tabs" tabBarStyle={{ margin: 0, border: 'none' }} />
      <Button type="text" size="small" icon={<PlusOutlined />} onClick={onNewSession} />
    </div>
  );
}
