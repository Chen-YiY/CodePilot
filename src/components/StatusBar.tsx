import { AppstoreOutlined } from '@ant-design/icons';
import { useSessionStore } from '../features/session/store';

export function StatusBar() {
  const sessions = useSessionStore((s) => s.sessions);

  return (
    <>
      <AppstoreOutlined className="mr-1" />
      <span>无活动会话</span>
      {sessions.length > 0 && (
        <span className="ml-4">{sessions.length} 个会话</span>
      )}
    </>
  );
}
