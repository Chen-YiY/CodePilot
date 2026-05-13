import { useCallback, useEffect, useRef, useState } from 'react';
import { Layout, Button, Typography, Tooltip } from 'antd';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { useAppStore } from '../stores/appStore';

const { Sider, Content, Header } = Layout;

const MIN_WIDTH = 200;
const MAX_WIDTH = 480;
const DEFAULT_WIDTH = 280;

interface AppLayoutProps {
  sidebarContent: React.ReactNode;
  mainContent: React.ReactNode;
  statusBarContent?: React.ReactNode;
  onNewSession?: () => void;
  onOpenSettings?: () => void;
}

export function AppLayout({
  sidebarContent,
  mainContent,
  statusBarContent,
  onNewSession,
  onOpenSettings,
}: AppLayoutProps) {
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggle = useAppStore((s) => s.toggleSidebar);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const dragging = useRef(false);
  const startX = useRef(0);
  const startWidth = useRef(0);

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      dragging.current = true;
      startX.current = e.clientX;
      startWidth.current = width;
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    },
    [width],
  );

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!dragging.current) return;
      const delta = e.clientX - startX.current;
      const next = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, startWidth.current + delta));
      setWidth(next);
    };
    const onMouseUp = () => {
      if (!dragging.current) return;
      dragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  return (
    <Layout className="h-screen overflow-hidden">
      <Sider
        width={width}
        collapsedWidth={0}
        collapsed={collapsed}
        trigger={null}
        className="!bg-[var(--cp-bg-sidebar)] border-r border-[var(--cp-border-default)] relative"
        theme="light"
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--cp-border-default)]">
            <Typography.Title level={4} className="!mb-0">
              CodePilot
            </Typography.Title>
            <Tooltip title="New Session">
              <Button type="text" size="small" icon={<PlusOutlined />} onClick={onNewSession} />
            </Tooltip>
          </div>
          <div className="flex-1 overflow-y-auto">{sidebarContent}</div>
          <div className="px-4 py-2 border-t border-[var(--cp-border-default)] flex items-center justify-between">
            <Tooltip title="Settings">
              <Button
                type="text"
                size="small"
                icon={<SettingOutlined />}
                onClick={onOpenSettings}
              />
            </Tooltip>
            <Typography.Text type="secondary" className="text-xs">
              v0.1.0
            </Typography.Text>
          </div>
        </div>
        {/* Resize handle */}
        {!collapsed && (
          <div
            className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-blue-400/30 active:bg-blue-400/50 transition-colors z-10"
            onMouseDown={onMouseDown}
          />
        )}
      </Sider>
      <Layout>
        <Header className="!bg-[var(--cp-bg-surface)] !px-2 !h-10 !leading-10 border-b border-[var(--cp-border-default)] flex items-center">
          <Button
            type="text"
            size="small"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={toggle}
          />
        </Header>
        <Content style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {mainContent}
        </Content>
        {statusBarContent && (
          <div className="h-6 px-3 flex items-center text-xs bg-[var(--cp-bg-secondary)] border-t border-[var(--cp-border-default)] text-[var(--cp-text-secondary)]">
            {statusBarContent}
          </div>
        )}
      </Layout>
    </Layout>
  );
}
