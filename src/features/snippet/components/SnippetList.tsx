import { useEffect, useState, useMemo } from 'react';
import { Typography, Button, Popconfirm, Input, Modal, Form, Tag, Spin } from 'antd';
import {
  PlusOutlined,
  DeleteOutlined,
  SendOutlined,
  EditOutlined,
  LoadingOutlined,
} from '@ant-design/icons';
import { useSnippetStore, type Snippet } from '../store';
import { useTerminalStore } from '../../terminal/store';
import { useAppStore } from '../../../stores/appStore';

export function SnippetList() {
  const snippets = useSnippetStore((s) => s.snippets);
  const loading = useSnippetStore((s) => s.loading);
  const fetchSnippets = useSnippetStore((s) => s.fetchSnippets);
  const createSnippet = useSnippetStore((s) => s.createSnippet);
  const updateSnippet = useSnippetStore((s) => s.updateSnippet);
  const deleteSnippet = useSnippetStore((s) => s.deleteSnippet);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchSnippets();
  }, [fetchSnippets]);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    for (const s of snippets) {
      if (s.category) cats.add(s.category);
    }
    return Array.from(cats).sort();
  }, [snippets]);

  const filtered = useMemo(() => {
    if (!selectedCategory) return snippets;
    return snippets.filter((s) => s.category === selectedCategory);
  }, [snippets, selectedCategory]);

  const insertSnippet = (content: string) => {
    const activeId = useAppStore.getState().activeSessionId;
    if (!activeId) return;
    const pty = useTerminalStore.getState().getTerminal(activeId);
    if (pty) pty.write(content + '\n');
  };

  const openCreate = () => {
    setEditingId(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (snippet: Snippet) => {
    setEditingId(snippet.id);
    form.setFieldsValue({
      title: snippet.title,
      content: snippet.content,
      category: snippet.category,
    });
    setModalOpen(true);
  };

  const handleOk = async () => {
    const values = await form.validateFields();
    if (editingId) {
      await updateSnippet(editingId, {
        title: values.title,
        content: values.content,
        category: values.category || null,
      });
    } else {
      await createSnippet(values.title, values.content, values.category);
    }
    form.resetFields();
    setModalOpen(false);
    setEditingId(null);
  };

  const handleCancel = () => {
    form.resetFields();
    setModalOpen(false);
    setEditingId(null);
  };

  return (
    <>
      <div className="flex items-center justify-between px-3 py-2">
        <Typography.Text strong className="text-xs">
          代码片段
        </Typography.Text>
        <Button type="text" size="small" icon={<PlusOutlined />} onClick={openCreate} />
      </div>

      {categories.length > 0 && (
        <div className="flex flex-wrap gap-1 px-3 pb-2">
          <Tag
            className="cursor-pointer"
            color={selectedCategory === null ? 'blue' : 'default'}
            onClick={() => setSelectedCategory(null)}
          >
            全部
          </Tag>
          {categories.map((cat) => (
            <Tag
              key={cat}
              className="cursor-pointer"
              color={selectedCategory === cat ? 'blue' : 'default'}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </Tag>
          ))}
        </div>
      )}

      <div className="flex flex-col">
        {loading ? (
          <div className="flex items-center justify-center py-4">
            <Spin indicator={<LoadingOutlined style={{ fontSize: 16 }} spin />} />
          </div>
        ) : (
          <>
            {filtered.length === 0 && (
              <div className="px-3 py-2 text-gray-400 text-xs text-center">
                {selectedCategory ? '该分类下无片段' : '暂无片段'}
              </div>
            )}
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between px-3 py-1 cursor-pointer group hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                <div className="flex-1 min-w-0 flex items-center gap-1">
                  <Typography.Text className="!text-xs truncate flex-1">
                    {item.title}
                  </Typography.Text>
                  {item.category && <Tag className="!text-[10px] !m-0">{item.category}</Tag>}
                </div>
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    type="text"
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => openEdit(item)}
                  />
                  <Button
                    type="text"
                    size="small"
                    icon={<SendOutlined />}
                    onClick={() => insertSnippet(item.content)}
                  />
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
        title={editingId ? '编辑片段' : '新建片段'}
        open={modalOpen}
        onOk={handleOk}
        onCancel={handleCancel}
        okText={editingId ? '保存' : '创建'}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" className="mt-4">
          <Form.Item name="title" label="标题" rules={[{ required: true, message: '请输入标题' }]}>
            <Input placeholder="片段标题" autoFocus />
          </Form.Item>
          <Form.Item name="category" label="分类">
            <Input placeholder="可选，如：prompt、command" />
          </Form.Item>
          <Form.Item
            name="content"
            label="内容"
            rules={[{ required: true, message: '请输入内容' }]}
          >
            <Input.TextArea placeholder="片段内容 / Prompt" rows={6} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
