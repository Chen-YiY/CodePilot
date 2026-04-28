import { useEffect, useState } from 'react';
import { List, Typography, Button, Popconfirm, Input, Modal } from 'antd';
import { PlusOutlined, DeleteOutlined, SendOutlined } from '@ant-design/icons';
import { useSnippetStore } from '../store';
import { useTerminalStore } from '../../terminal/store';
import { useAppStore } from '../../../stores/appStore';

export function SnippetList() {
  const { snippets, fetchSnippets, createSnippet, deleteSnippet } = useSnippetStore();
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
      <List
        size="small"
        dataSource={snippets}
        renderItem={(item) => (
          <List.Item
            className="!px-3 !py-1 cursor-pointer group"
            actions={[
              <Button key="send" type="text" size="small" icon={<SendOutlined />} onClick={() => insertSnippet(item.content)} />,
              <Popconfirm key="del" title="确认删除?" onConfirm={() => deleteSnippet(item.id)}>
                <Button type="text" size="small" icon={<DeleteOutlined />} danger className="!hidden group-hover:!inline-flex" />
              </Popconfirm>,
            ]}
          >
            <List.Item.Meta title={<Typography.Text className="!text-xs">{item.title}</Typography.Text>} />
          </List.Item>
        )}
        locale={{ emptyText: '暂无片段' }}
      />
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
