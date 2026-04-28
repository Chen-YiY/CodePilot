import { useEffect, useState } from 'react';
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

function App() {
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const activeSessionId = useAppStore((s) => s.activeSessionId);

  useEffect(() => { loadSettings(); }, [loadSettings]);

  const handleCreate = async (title: string, projectPath?: string, cliArgs?: string) => {
    const session = await useSessionStore.getState().createSession(title, projectPath, cliArgs);
    useAppStore.getState().setActiveSession(session.id);
  };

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
