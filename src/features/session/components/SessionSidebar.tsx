import { useEffect, useState } from 'react';
import { Input, Typography, Collapse, Empty, Spin } from 'antd';
import { SearchOutlined, StarFilled, LoadingOutlined } from '@ant-design/icons';
import { useSessionStore, type Session } from '../store';
import { useAppStore } from '../../../stores/appStore';
import { SessionCard } from './SessionCard';
import { NewSessionDialog } from './NewSessionDialog';
import { SnippetList } from '../../snippet/components/SnippetList';

export function SessionSidebar() {
  const { sessions, loading, fetchSessions, createSession, updateSession, deleteSession } = useSessionStore();
  const { activeSessionId, setActiveSession } = useAppStore();
  const [search, setSearch] = useState('');
  const [newDialogOpen, setNewDialogOpen] = useState(false);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  const favorites = sessions.filter((s) => s.is_favorite);
  const filtered = sessions.filter((s) =>
    !search || s.title.toLowerCase().includes(search.toLowerCase()) || (s.project_path || '').toLowerCase().includes(search.toLowerCase())
  );
  const nonFavorites = filtered.filter((s) => !s.is_favorite);
  const byProject = new Map<string, Session[]>();
  nonFavorites.forEach((s) => {
    const key = s.project_path || '未分类';
    const group = byProject.get(key) || [];
    group.push(s);
    byProject.set(key, group);
  });

  const handleCreate = async (title: string, projectPath?: string, cliArgs?: string) => {
    const session = await createSession(title, projectPath, cliArgs);
    setActiveSession(session.id);
  };

  return (
    <>
      <div className="p-2">
        <Input placeholder="搜索会话..." prefix={<SearchOutlined />} value={search} onChange={(e) => setSearch(e.target.value)} size="small" allowClear />
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Spin indicator={<LoadingOutlined style={{ fontSize: 18 }} spin />} />
        </div>
      ) : (
      <>
      {favorites.length > 0 && (
        <div className="mb-2">
          <div className="flex items-center gap-1 px-3 py-1 text-xs text-gray-500 font-medium">
            <StarFilled className="text-yellow-400" /><span>收藏</span>
          </div>
          {favorites.map((s) => (
            <SessionCard key={s.id} session={s} isActive={s.id === activeSessionId} onClick={() => setActiveSession(s.id)}
              onFavorite={() => updateSession(s.id, { is_favorite: !s.is_favorite })} onDelete={() => deleteSession(s.id)}
              onClone={() => handleCreate(s.title + ' (副本)', s.project_path || undefined, s.cli_args || undefined)} />
          ))}
        </div>
      )}
      {Array.from(byProject.entries()).map(([project, group]) => (
        <div key={project} className="mb-1">
          <Collapse ghost size="small" defaultActiveKey={[project]} items={[{
            key: project,
            label: <Typography.Text type="secondary" className="!text-xs" ellipsis>{project}</Typography.Text>,
            children: group.map((s) => (
              <SessionCard key={s.id} session={s} isActive={s.id === activeSessionId} onClick={() => setActiveSession(s.id)}
                onFavorite={() => updateSession(s.id, { is_favorite: !s.is_favorite })} onDelete={() => deleteSession(s.id)}
                onClone={() => handleCreate(s.title + ' (副本)', s.project_path || undefined, s.cli_args || undefined)} />
            )),
          }]} />
        </div>
      ))}
      {filtered.length === 0 && (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={<Typography.Text type="secondary" className="!text-xs">{search ? '无匹配会话' : '暂无会话'}</Typography.Text>} />
      )}
      </>
      )}
      {/* Snippets section */}
      <div className="border-t border-gray-200 dark:border-gray-700 mt-2">
        <SnippetList />
      </div>
      <NewSessionDialog open={newDialogOpen} onClose={() => setNewDialogOpen(false)} onCreate={handleCreate} />
    </>
  );
}
