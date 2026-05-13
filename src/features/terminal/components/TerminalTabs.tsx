import { CloseOutlined, HolderOutlined } from '@ant-design/icons';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  horizontalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useAppStore } from '../../../stores/appStore';
import { useSessionStore } from '../../session/store';
import { useTerminalStore } from '../store';

function SortableTab({ id, children }: { id: string; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    display: 'inline-flex',
  };
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      {children}
    </div>
  );
}

export function TerminalTabs() {
  const activeSessionId = useAppStore((s) => s.activeSessionId);
  const openTabIds = useAppStore((s) => s.openTabIds);
  const setActiveSession = useAppStore((s) => s.setActiveSession);
  const closeTab = useAppStore((s) => s.closeTab);
  const sessions = useSessionStore((s) => s.sessions);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      // 拖拽排序只影响 openTabIds 顺序
      const ids = [...openTabIds];
      const fromIdx = ids.indexOf(active.id as string);
      const toIdx = ids.indexOf(over.id as string);
      if (fromIdx !== -1 && toIdx !== -1) {
        ids.splice(fromIdx, 1);
        ids.splice(toIdx, 0, active.id as string);
        useAppStore.setState({ openTabIds: ids });
      }
    }
  };

  const handleClose = (sessionId: string) => {
    useTerminalStore.getState().unregisterTerminal(sessionId);
    closeTab(sessionId);
  };

  return (
    <div className="flex items-center bg-[var(--cp-bg-secondary)] border-b border-[var(--cp-border-default)] px-1">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={openTabIds} strategy={horizontalListSortingStrategy}>
          <div className="flex items-center flex-1 overflow-x-auto">
            {openTabIds.map((id) => {
              const s = sessions.find((sess) => sess.id === id);
              if (!s) return null;
              return (
                <SortableTab key={id} id={id}>
                  <div
                    className={`inline-flex items-center gap-1 px-4 py-1 text-xs cursor-pointer border-b-2 whitespace-nowrap
                      ${
                        id === activeSessionId
                          ? 'border-blue-500 text-[var(--cp-text-primary)] bg-[var(--cp-bg-surface)]'
                          : 'border-transparent text-[var(--cp-text-secondary)] hover:text-[var(--cp-text-primary)]'
                      }`}
                    onClick={() => setActiveSession(id)}
                  >
                    <HolderOutlined className="!text-[10px] text-[var(--cp-text-muted)] cursor-grab" />
                    {s.is_favorite && <span className="text-yellow-400">★</span>}
                    <span className="max-w-[200px] truncate">{s.title}</span>
                    <CloseOutlined
                      className="!text-[10px] ml-1 hover:!text-red-400 transition-colors"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClose(id);
                      }}
                    />
                  </div>
                </SortableTab>
              );
            })}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
