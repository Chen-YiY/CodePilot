import { useEffect, useState } from 'react';
import { Typography, Button, Popconfirm, Input, Modal, Spin } from 'antd';
import { PlusOutlined, DeleteOutlined, SendOutlined, LoadingOutlined } from '@ant-design/icons';
import { useSnippetStore } from '../store';
import { useTerminalStore } from '../../terminal/store';
import { useAppStore } from '../../../stores/appStore';

export function SnippetList() {
  const { snippets, loading, fetchSnippets, createSnippet, deleteSnippet } = useSnippetStore();
  const [editModal, setEditModal] = useState<{ open: boolean; title: string; content: string }>({ open: false, title: '', content: '' });

  useEffect(() => { fetchSnippets(); }, [fetchSnippets]);

  const insertSnippet = (content: string) => {
    const activeId = useAppStore.getState().activeSessionId;
    if (!activeId) return;
    const pty = useTerminalStore.getState().getTerminal(activeId);
    if (pty) pty.write(content + '\n');
  };

  return (
    <>
      <div className="flex items-center justify-between px-3 py-2">
        <Typography.Text strong className="text-xs">代码片段</Typography.Text>
        <Button type="text" size="small" icon={<PlusOutlined />} onClick={() => setEditModal({ open: true, title: '', content: '' })} />
      </div>
      <div className="flex flex-col">
        {loading ? (
          <div className="flex items-center justify-center py-4">
            <Spin indicator={<LoadingOutlined style={{ fontSize: 16 }} spin />} />
          </div>
        ) : (
        <>
        {snippets.length === 0 && (
          <div className="px-3 py-2 text-gray-400 text-xs text-center">暂无片段</div>
        )}
        {snippets.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between px-3 py-1 cursor-pointer group hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            <Typography.Text className="!text-xs truncate flex-1">{item.title}</Typography.Text>
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button type="text" size="small" icon={<SendOutlined />} onClick={() => insertSnippet(item.content)} />
              <Popconfirm title="确认删除?" onConfirm={() => deleteSnippet(item.id)}>
                <Button type="text" size="small" icon={<DeleteOutlined />} danger />
              </Popconfirm>
            </div>
          </div>
        ))}
        </>
        )}
      </div>
      <Modal
        title="新建片段"
        open={editModal.open}
        onOk={async () => {
          if (editModal.title && editModal.content) await createSnippet(editModal.title, editModal.content);
          setEditModal({ open: false, title: '', content: '' });
        }}
        onCancel={() => setEditModal({ open: false, title: '', content: '' })}
      >
        <Input placeholder="片段标题" value={editModal.title} onChange={(e) => setEditModal((p) => ({ ...p, title: e.target.value }))} className="mb-2" />
        <Input.TextArea placeholder="片段内容 / Prompt" value={editModal.content} onChange={(e) => setEditModal((p) => ({ ...p, content: e.target.value }))} rows={6} />
      </Modal>
    </>
  );
}
