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

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    dragging.current = true;
    startX.current = e.clientX;
    startWidth.current = width;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, [width]);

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
        className="!bg-white dark:!bg-gray-900 border-r border-gray-200 dark:border-gray-700 relative"
        theme="light"
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <Typography.Title level={4} className="!mb-0">
              CodePilot
            </Typography.Title>
            <Tooltip title="New Session">
              <Button type="text" size="small" icon={<PlusOutlined />} onClick={onNewSession} />
            </Tooltip>
          </div>
          <div className="flex-1 overflow-y-auto">
            {sidebarContent}
          </div>
          <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <Tooltip title="Settings">
              <Button type="text" size="small" icon={<SettingOutlined />} onClick={onOpenSettings} />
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
        <Header className="!bg-white dark:!bg-gray-800 !px-2 !h-10 !leading-10 border-b border-gray-200 dark:border-gray-700 flex items-center">
          <Button
            type="text"
            size="small"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={toggle}
          />
        </Header>
        <Content className="relative overflow-hidden">
          {mainContent}
        </Content>
        {statusBarContent && (
          <div className="h-6 px-3 flex items-center text-xs bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 text-gray-500">
            {statusBarContent}
          </div>
        )}
      </Layout>
    </Layout>
  );
}
