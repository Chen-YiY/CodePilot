import { Layout, Button, Typography, Tooltip } from 'antd';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { useAppStore } from '../stores/appStore';

const { Sider, Content, Header } = Layout;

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

  return (
    <Layout className="h-screen overflow-hidden">
      <Sider
        width={280}
        collapsedWidth={0}
        collapsed={collapsed}
        trigger={null}
        className="!bg-white dark:!bg-gray-900 border-r border-gray-200 dark:border-gray-700"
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
      </Sider>
      <Layout>
        <Header className="!bg-white dark:!bg-gray-800 !px-2 !h-8 !leading-8 border-b border-gray-200 dark:border-gray-700 flex items-center">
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
