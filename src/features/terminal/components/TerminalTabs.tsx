import { Tabs, Button, Popconfirm } from 'antd';
import { PlusOutlined, CloseOutlined, HolderOutlined } from '@ant-design/icons';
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

interface TerminalTabsProps { onNewSession: () => void; }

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

export function TerminalTabs({ onNewSession }: TerminalTabsProps) {
  const { activeSessionId, setActiveSession } = useAppStore();
  const { sessions, reorderSessions } = useSessionStore();
  const terminals = useTerminalStore((s) => s.terminals);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      reorderSessions(active.id as string, over.id as string);
    }
  };

  const handleClose = (sessionId: string) => {
    useTerminalStore.getState().unregisterTerminal(sessionId);
    useSessionStore.getState().deleteSession(sessionId);
    if (activeSessionId === sessionId) {
      const remaining = sessions.filter((s) => s.id !== sessionId);
      setActiveSession(remaining.length > 0 ? remaining[0].id : null);
    }
  };

  const sessionIds = sessions.map((s) => s.id);

  return (
    <div className="flex items-center bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-1">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={sessionIds} strategy={horizontalListSortingStrategy}>
          <div className="flex items-center flex-1 overflow-x-auto">
            {sessions.map((s) => (
              <SortableTab key={s.id} id={s.id}>
                <div
                  className={`inline-flex items-center gap-1 px-3 py-1 text-xs cursor-pointer border-b-2 whitespace-nowrap
                    ${s.id === activeSessionId
                      ? 'border-blue-500 text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700'
                      : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                    }`}
                  onClick={() => setActiveSession(s.id)}
                >
                  <HolderOutlined className="!text-[10px] text-gray-300 dark:text-gray-600 cursor-grab" />
                  {s.is_favorite && <span className="text-yellow-400">★</span>}
                  <span className="max-w-[100px] truncate">{s.title}</span>
                  <Popconfirm
                    title={terminals.has(s.id) ? '终端正在运行，确认关闭？' : '确认关闭此标签？'}
                    onConfirm={(e) => { e?.stopPropagation(); handleClose(s.id); }}
                    onCancel={(e) => e?.stopPropagation()}
                    okText="关闭"
                    cancelText="取消"
                  >
                    <CloseOutlined
                      className="!text-[10px] ml-1 hover:!text-red-400 transition-colors"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </Popconfirm>
                </div>
              </SortableTab>
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <Button type="text" size="small" icon={<PlusOutlined />} onClick={onNewSession} className="shrink-0" />
    </div>
  );
}
