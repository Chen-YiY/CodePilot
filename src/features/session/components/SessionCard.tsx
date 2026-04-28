import { Dropdown, Typography } from 'antd';
import { StarFilled, StarOutlined, DeleteOutlined, CopyOutlined } from '@ant-design/icons';
import type { MenuProps } from 'antd';
import type { Session } from '../store';
import { formatRelativeTime } from '../hooks/useRelativeTime';

interface SessionCardProps {
  session: Session;
  isActive: boolean;
  onClick: () => void;
  onFavorite: () => void;
  onDelete: () => void;
  onClone: () => void;
}

export function SessionCard({ session, isActive, onClick, onFavorite, onDelete, onClone }: SessionCardProps) {
  const contextMenuItems: MenuProps['items'] = [
    { key: 'favorite', icon: session.is_favorite ? <StarFilled /> : <StarOutlined />, label: session.is_favorite ? '取消收藏' : '收藏', onClick: onFavorite },
    { key: 'clone', icon: <CopyOutlined />, label: '克隆会话', onClick: onClone },
    { type: 'divider' },
    { key: 'delete', icon: <DeleteOutlined />, label: '删除', danger: true, onClick: onDelete },
  ];

  return (
    <Dropdown menu={{ items: contextMenuItems }} trigger={['contextMenu']}>
      <div
        className={`flex items-center gap-2 px-3 py-2 cursor-pointer rounded-md mx-2 mb-0.5 transition-colors ${
          isActive ? 'bg-blue-50 dark:bg-blue-900/30 border-l-2 border-blue-500' : 'hover:bg-gray-100 dark:hover:bg-gray-800'
        }`}
        onClick={onClick}
      >
        {session.color && <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: session.color }} />}
        <div className="flex-1 min-w-0">
          <Typography.Text className="!text-sm block truncate" ellipsis={{ tooltip: session.title }}>{session.title}</Typography.Text>
          <Typography.Text type="secondary" className="!text-xs">{formatRelativeTime(session.updated_at)}</Typography.Text>
        </div>
        {session.is_favorite && <StarFilled className="text-yellow-400 text-xs flex-shrink-0" />}
      </div>
    </Dropdown>
  );
}
