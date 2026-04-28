import { useEffect, useState, useCallback } from 'react';
import { AppLayout } from './components/AppLayout';
import { StatusBar } from './components/StatusBar';
import { SessionSidebar } from './features/session/components/SessionSidebar';
import { TerminalTabs } from './features/terminal/components/TerminalTabs';
import { TerminalPane } from './features/terminal/components/TerminalPane';
import { TerminalStatusBar } from './features/terminal/components/TerminalStatusBar';
import { NewSessionDialog } from './features/session/components/NewSessionDialog';
import { useSettingsStore } from './features/settings/store';
import { useAppStore } from './stores/appStore';
import { useSessionStore } from './features/session/store';
import { useTerminalStore } from './features/terminal/store';

function App() {
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const activeSessionId = useAppStore((s) => s.activeSessionId);

  useEffect(() => { loadSettings(); }, [loadSettings]);

  const handleCreate = useCallback(async (title: string, projectPath?: string, cliArgs?: string) => {
    const session = await useSessionStore.getState().createSession(title, projectPath, cliArgs);
    useAppStore.getState().setActiveSession(session.id);
  }, []);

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
          useSessionStore.getState().deleteSession(activeId);
          useAppStore.getState().setActiveSession(null);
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
          <div className="flex flex-col h-full">
            <TerminalTabs onNewSession={() => setNewDialogOpen(true)} />
            <div className="flex-1 overflow-hidden"><TerminalPane /></div>
          </div>
        }
        statusBarContent={activeSessionId ? <TerminalStatusBar /> : <StatusBar />}
        onNewSession={() => setNewDialogOpen(true)}
      />
      <NewSessionDialog open={newDialogOpen} onClose={() => setNewDialogOpen(false)} onCreate={handleCreate} />
    </>
  );
}

export default App;
