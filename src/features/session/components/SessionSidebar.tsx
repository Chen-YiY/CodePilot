import { useEffect, useMemo, useState } from 'react';
import { Input, Typography, Empty, Spin, Dropdown } from 'antd';
import {
  SearchOutlined,
  LoadingOutlined,
  FolderOutlined,
  FolderAddOutlined,
  CaretDownOutlined,
  CaretRightOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { useSessionStore, type Session } from '../store';
import { useAppStore } from '../../../stores/appStore';
import { SessionCard } from './SessionCard';
import { NewSessionDialog } from './NewSessionDialog';
import { SnippetList } from '../../snippet/components/SnippetList';

export function SessionSidebar() {
  const sessions = useSessionStore((s) => s.sessions);
  const loading = useSessionStore((s) => s.loading);
  const fetchSessions = useSessionStore((s) => s.fetchSessions);
  const createSession = useSessionStore((s) => s.createSession);
  const deleteSession = useSessionStore((s) => s.deleteSession);
  const activeSessionId = useAppStore((s) => s.activeSessionId);
  const openTabIds = useAppStore((s) => s.openTabIds);
  const openTab = useAppStore((s) => s.openTab);
  const [search, setSearch] = useState('');
  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const [presetPath, setPresetPath] = useState<string | undefined>();
  const [collapsedFolders, setCollapsedFolders] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const { filtered, byProject } = useMemo(() => {
    const f = sessions.filter(
      (s) =>
        !search ||
        s.title.toLowerCase().includes(search.toLowerCase()) ||
        (s.project_path || '').toLowerCase().includes(search.toLowerCase()),
    );
    const nonFavorites = f.filter((s) => !s.is_favorite);
    const grouped = new Map<string, Session[]>();
    nonFavorites.forEach((s) => {
      const key = s.project_path || '未分类';
      const group = grouped.get(key) || [];
      group.push(s);
      grouped.set(key, group);
    });
    return { filtered: f, byProject: grouped };
  }, [sessions, search]);

  const handleCreate = async (title: string, projectPath?: string, cliArgs?: string) => {
    const session = await createSession(title, projectPath, cliArgs);
    openTab(session.id);
  };

  const handleNewInFolder = (projectPath: string) => {
    setPresetPath(projectPath);
    setNewDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setNewDialogOpen(false);
    setPresetPath(undefined);
  };

  const toggleFolder = (key: string) => {
    setCollapsedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <>
      <div className="p-2">
        <Input
          placeholder="搜索会话..."
          prefix={<SearchOutlined />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          size="small"
          allowClear
        />
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Spin indicator={<LoadingOutlined style={{ fontSize: 18 }} spin />} />
        </div>
      ) : (
        <>
          {Array.from(byProject.entries()).map(([project, group]) => {
            const isCollapsed = collapsedFolders.has(project);
            const isUncategorized = project === '未分类';

            // 文件夹右键菜单
            const folderMenuItems: MenuProps['items'] = !isUncategorized
              ? [
                  {
                    key: 'new',
                    icon: <FolderAddOutlined />,
                    label: '新建会话',
                    onClick: () => handleNewInFolder(project),
                  },
                ]
              : [];

            const header = (
              <div
                className="flex items-center gap-1 px-3 py-1.5 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md mx-2 mb-0.5 transition-colors"
                onClick={() => toggleFolder(project)}
              >
                {isCollapsed ? (
                  <CaretRightOutlined className="!text-[10px] text-gray-400" />
                ) : (
                  <CaretDownOutlined className="!text-[10px] text-gray-400" />
                )}
                <FolderOutlined className="text-gray-400" />
                <Typography.Text type="secondary" className="!text-xs flex-1 truncate">
                  {project}
                </Typography.Text>
                <Typography.Text type="secondary" className="!text-[10px]">
                  {group.length}
                </Typography.Text>
              </div>
            );

            return (
              <div key={project} className="mb-1">
                {folderMenuItems.length > 0 ? (
                  <Dropdown menu={{ items: folderMenuItems }} trigger={['contextMenu']}>
                    {header}
                  </Dropdown>
                ) : (
                  header
                )}
                {!isCollapsed &&
                  group.map((s) => (
                    <SessionCard
                      key={s.id}
                      session={s}
                      isActive={s.id === activeSessionId}
                      isOpen={openTabIds.includes(s.id)}
                      onClick={() => openTab(s.id)}
                      onDelete={() => deleteSession(s.id)}
                    />
                  ))}
              </div>
            );
          })}
          {filtered.length === 0 && (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <Typography.Text type="secondary" className="!text-xs">
                  {search ? '无匹配会话' : '暂无会话'}
                </Typography.Text>
              }
            />
          )}
        </>
      )}
      {/* Snippets section */}
      <div className="border-t border-gray-200 dark:border-gray-700 mt-2">
        <SnippetList />
      </div>
      <NewSessionDialog
        open={newDialogOpen}
        onClose={handleCloseDialog}
        onCreate={handleCreate}
        presetPath={presetPath}
      />
    </>
  );
}
