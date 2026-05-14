import { Modal, Input, Form, Select, Button, Tag, Tooltip } from 'antd';
import { FolderOpenOutlined } from '@ant-design/icons';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { useMemo, useState, useEffect } from 'react';
import { useSessionStore } from '../store';

// 常用 Claude CLI 命令预设
const CLI_PRESETS = [
  { value: '', label: '无参数' },
  { value: '--model sonnet', label: '--model sonnet（使用 Sonnet 模型）' },
  { value: '--model opus', label: '--model opus（使用 Opus 模型）' },
  { value: '--model haiku', label: '--model haiku（使用 Haiku 模型，快速响应）' },
  {
    value: '--dangerously-skip-permissions',
    label: '--dangerously-skip-permissions（跳过权限确认）',
  },
  { value: '--verbose', label: '--verbose（详细输出模式）' },
  { value: '--print', label: '--print（非交互模式，单次执行）' },
  { value: '--resume', label: '--resume（恢复上次会话）' },
];

interface NewSessionDialogProps {
  open: boolean;
  onClose: () => void;
  onCreate: (title: string, projectPath?: string, cliArgs?: string) => Promise<void>;
  presetPath?: string;
}

async function openFolderPicker(): Promise<string | null> {
  try {
    const selected = await openDialog({
      directory: true,
      multiple: false,
      title: '选择项目目录',
    });
    if (selected && typeof selected === 'string') {
      return selected;
    }
    return null;
  } catch {
    return null;
  }
}

export function NewSessionDialog({ open, onClose, onCreate, presetPath }: NewSessionDialogProps) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [projectPath, setProjectPath] = useState('');
  const sessions = useSessionStore((s) => s.sessions);

  // 当 presetPath 变化或对话框打开时设置路径
  useEffect(() => {
    if (open) {
      setProjectPath(presetPath || '');
      form.setFieldsValue({ projectPath: presetPath || '' });
    }
  }, [open, presetPath, form]);

  // 从已有会话中提取历史项目路径，去重，最多 8 个
  const historyPaths = useMemo(() => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const s of sessions) {
      if (s.project_path && !seen.has(s.project_path)) {
        seen.add(s.project_path);
        result.push(s.project_path);
        if (result.length >= 8) break;
      }
    }
    return result;
  }, [sessions]);

  const handleOk = async () => {
    const values = await form.validateFields();
    setLoading(true);
    try {
      await onCreate(values.title, projectPath, values.cliArgs);
      form.resetFields();
      setProjectPath('');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleSelectFolder = async () => {
    const folder = await openFolderPicker();
    if (folder) {
      setProjectPath(folder);
      form.setFieldsValue({ projectPath: folder });
    }
  };

  const handleSelectHistory = (p: string) => {
    setProjectPath(p);
    form.setFieldsValue({ projectPath: p });
  };

  return (
    <Modal
      title="新建会话"
      open={open}
      onOk={handleOk}
      onCancel={() => {
        form.resetFields();
        setProjectPath('');
        onClose();
      }}
      confirmLoading={loading}
      okText="创建"
      destroyOnHidden
    >
      <Form form={form} layout="vertical" className="mt-4">
        <Form.Item
          name="title"
          label="会话名称"
          rules={[{ required: true, message: '请输入名称' }]}
        >
          <Input placeholder="My Claude Session" autoFocus />
        </Form.Item>
        <Form.Item label="项目路径">
          <Input
            value={projectPath}
            placeholder="点击右侧按钮选择目录..."
            readOnly
            addonAfter={
              <Button
                type="text"
                size="small"
                icon={<FolderOpenOutlined />}
                onClick={handleSelectFolder}
                style={{ margin: '-4px -8px' }}
              />
            }
          />
          <Form.Item name="projectPath" noStyle>
            <input type="hidden" />
          </Form.Item>
          {historyPaths.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {historyPaths.map((p) => (
                <Tooltip key={p} title={p}>
                  <Tag
                    className="cursor-pointer"
                    color={projectPath === p ? 'blue' : 'default'}
                    onClick={() => handleSelectHistory(p)}
                  >
                    {p.split(/[/\\]/).pop()}
                  </Tag>
                </Tooltip>
              ))}
            </div>
          )}
        </Form.Item>
        <Form.Item name="cliArgs" label="CLI 参数">
          <Select
            placeholder="选择常用命令或自定义输入"
            allowClear
            showSearch
            options={CLI_PRESETS}
            dropdownRender={(menu) => (
              <>
                {menu}
                <div className="px-2 py-1 text-xs text-gray-400 border-t mt-1 pt-1">
                  也可直接输入自定义参数
                </div>
              </>
            )}
            filterOption={(input, option) =>
              (option?.label as string)?.toLowerCase().includes(input.toLowerCase()) ?? false
            }
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
