import { useEffect, useState, useCallback } from 'react';
import { Drawer, Typography, Select, Input, Slider, InputNumber } from 'antd';
import { AppLayout } from './components/AppLayout';
import { StatusBar } from './components/StatusBar';
import { SessionSidebar } from './features/session/components/SessionSidebar';
import { TerminalTabs } from './features/terminal/components/TerminalTabs';
import { TerminalPane } from './features/terminal/components/TerminalPane';
import { TerminalStatusBar } from './features/terminal/components/TerminalStatusBar';
import { NewSessionDialog } from './features/session/components/NewSessionDialog';
import { ThemeSwitcher } from './features/settings/components/ThemeSwitcher';
import { DataManager } from './features/settings/components/DataManager';
import { useSettingsStore } from './features/settings/store';
import { useAppStore } from './stores/appStore';
import { useSessionStore } from './features/session/store';
import { useTerminalStore } from './features/terminal/store';
import { MONOSPACE_FONTS } from './features/terminal/config';

function TerminalArea() {
  const openTabIds = useAppStore((s) => s.openTabIds);
  const activeSessionId = useAppStore((s) => s.activeSessionId);

  if (openTabIds.length === 0) {
    return (
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--cp-text-muted)',
        }}
      >
        选择或创建会话以开始
      </div>
    );
  }

  return (
    <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
      {openTabIds.map((id) => (
        <TerminalPane key={id} sessionId={id} active={id === activeSessionId} />
      ))}
    </div>
  );
}

function App() {
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const closeBehavior = useSettingsStore((s) => s.closeBehavior);
  const defaultShell = useSettingsStore((s) => s.defaultShell);
  const setCloseBehavior = useSettingsStore((s) => s.setCloseBehavior);
  const setDefaultShell = useSettingsStore((s) => s.setDefaultShell);
  const terminalFont = useSettingsStore((s) => s.terminalFont);
  const terminalFontSize = useSettingsStore((s) => s.terminalFontSize);
  const setTerminalFont = useSettingsStore((s) => s.setTerminalFont);
  const setTerminalFontSize = useSettingsStore((s) => s.setTerminalFontSize);
  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const activeSessionId = useAppStore((s) => s.activeSessionId);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleCreate = useCallback(
    async (title: string, projectPath?: string, cliArgs?: string) => {
      const session = await useSessionStore.getState().createSession(title, projectPath, cliArgs);
      useAppStore.getState().openTab(session.id);
    },
    [],
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey;

      // Ctrl+B: Toggle sidebar
      if (ctrl && e.key === 'b') {
        e.preventDefault();
        useAppStore.getState().toggleSidebar();
      }

      // Ctrl+N: New session
      if (ctrl && e.key === 'n') {
        e.preventDefault();
        setNewDialogOpen(true);
      }

      // Ctrl+W: Close active tab
      if (ctrl && e.key === 'w') {
        e.preventDefault();
        const activeId = useAppStore.getState().activeSessionId;
        if (activeId) {
          useTerminalStore.getState().unregisterTerminal(activeId);
          useAppStore.getState().closeTab(activeId);
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <>
      <AppLayout
        sidebarContent={<SessionSidebar />}
        mainContent={
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
            <TerminalTabs />
            <TerminalArea />
          </div>
        }
        statusBarContent={activeSessionId ? <TerminalStatusBar /> : <StatusBar />}
        onNewSession={() => setNewDialogOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <NewSessionDialog
        open={newDialogOpen}
        onClose={() => setNewDialogOpen(false)}
        onCreate={handleCreate}
      />
      <Drawer
        title={<Typography.Text strong>设置</Typography.Text>}
        placement="right"
        width={320}
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      >
        <div className="flex flex-col gap-6">
          <div>
            <Typography.Text type="secondary" className="text-xs block mb-2">
              外观主题
            </Typography.Text>
            <ThemeSwitcher />
          </div>
          <div>
            <Typography.Text type="secondary" className="text-xs block mb-2">
              关闭行为
            </Typography.Text>
            <Select
              value={closeBehavior}
              onChange={setCloseBehavior}
              options={[
                { value: 'minimize_to_tray', label: '最小化到托盘' },
                { value: 'exit', label: '退出应用' },
                { value: 'ask', label: '每次询问' },
              ]}
              className="w-full"
              size="small"
            />
          </div>
          <div>
            <Typography.Text type="secondary" className="text-xs block mb-2">
              默认 Shell
            </Typography.Text>
            <Input
              value={defaultShell}
              onChange={(e) => setDefaultShell(e.target.value)}
              placeholder="powershell.exe"
              size="small"
              allowClear
            />
          </div>
          <div>
            <Typography.Text type="secondary" className="text-xs block mb-2">
              终端字体
            </Typography.Text>
            <Select
              value={terminalFont}
              onChange={setTerminalFont}
              options={MONOSPACE_FONTS.map((f) => ({
                value: f,
                label: f,
              }))}
              className="w-full"
              size="small"
              optionLabelProp="label"
              popupMatchSelectWidth={false}
            />
          </div>
          <div>
            <Typography.Text type="secondary" className="text-xs block mb-2">
              终端字号
            </Typography.Text>
            <div className="flex items-center gap-3">
              <Slider
                min={10}
                max={24}
                step={1}
                value={terminalFontSize}
                onChange={setTerminalFontSize}
                className="flex-1"
              />
              <InputNumber
                min={10}
                max={24}
                value={terminalFontSize}
                onChange={(v) => v !== null && setTerminalFontSize(v)}
                size="small"
                className="!w-16"
              />
            </div>
          </div>
          <DataManager />
        </div>
      </Drawer>
    </>
  );
}

export default App;
