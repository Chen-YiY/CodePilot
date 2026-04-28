import { Modal, Input, Form } from 'antd';
import { useState } from 'react';

interface NewSessionDialogProps {
  open: boolean;
  onClose: () => void;
  onCreate: (title: string, projectPath?: string, cliArgs?: string) => Promise<void>;
}

export function NewSessionDialog({ open, onClose, onCreate }: NewSessionDialogProps) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleOk = async () => {
    const values = await form.validateFields();
    setLoading(true);
    try {
      await onCreate(values.title, values.projectPath, values.cliArgs);
      form.resetFields();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="新建会话" open={open} onOk={handleOk} onCancel={() => { form.resetFields(); onClose(); }} confirmLoading={loading} okText="创建" destroyOnHidden>
      <Form form={form} layout="vertical" className="mt-4">
        <Form.Item name="title" label="会话名称" rules={[{ required: true, message: '请输入名称' }]}>
          <Input placeholder="My Claude Session" autoFocus />
        </Form.Item>
        <Form.Item name="projectPath" label="项目路径">
          <Input placeholder="D:\Code\MyProject" />
        </Form.Item>
        <Form.Item name="cliArgs" label="CLI 参数">
          <Input placeholder="--model claude-sonnet-4-20250514" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
