import { useEffect, useState } from 'react';
import { Typography, Button, Space, Modal, message } from 'antd';
import { FolderOpenOutlined, SwapOutlined } from '@ant-design/icons';
import { invoke } from '@tauri-apps/api/core';
import { open as openDialog } from '@tauri-apps/plugin-dialog';

interface DbInfo {
  path: string;
  size_bytes: number;
  size_display: string;
}

export function DataManager() {
  const [info, setInfo] = useState<DbInfo | null>(null);

  const loadInfo = async () => {
    try {
      const data = await invoke<DbInfo>('db_get_info');
      setInfo(data);
    } catch {
      message.error('获取数据库信息失败');
    }
  };

  useEffect(() => {
    loadInfo(); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);

  const handleOpenFolder = async () => {
    if (!info) return;
    try {
      await invoke('db_open_folder', { path: info.path });
    } catch {
      message.error('打开文件夹失败');
    }
  };

  const handleChangeDir = async () => {
    try {
      const selected = await openDialog({
        directory: true,
        multiple: false,
        title: '选择新的数据存储目录',
      });
      if (!selected || typeof selected !== 'string') return;

      Modal.confirm({
        title: '确认迁移数据',
        content: `将把数据库从当前目录迁移到:\n${selected}\n\n迁移完成后建议重启应用。`,
        okText: '确认迁移',
        cancelText: '取消',
        onOk: async () => {
          try {
            await invoke('db_set_custom_dir', { dir: selected });
            message.success('数据迁移成功，建议重启应用');
            await loadInfo();
          } catch (e) {
            message.error(`迁移失败: ${e}`);
          }
        },
      });
    } catch {
      // 用户取消选择
    }
  };

  return (
    <div>
      <Typography.Text type="secondary" className="text-xs block mb-3">
        数据存储
      </Typography.Text>

      <div className="mb-3">
        <Typography.Text className="text-xs block mb-1">存储路径</Typography.Text>
        <Typography.Text className="!text-xs block mb-2" code style={{ wordBreak: 'break-all' }}>
          {info?.path || '加载中...'}
        </Typography.Text>
        <Space size="small">
          <Button size="small" icon={<FolderOpenOutlined />} onClick={handleOpenFolder}>
            打开文件夹
          </Button>
          <Button size="small" icon={<SwapOutlined />} onClick={handleChangeDir}>
            更改目录
          </Button>
        </Space>
      </div>

      <div>
        <Typography.Text className="text-xs block mb-1">数据库大小</Typography.Text>
        <Typography.Text strong className="!text-sm">
          {info?.size_display || '计算中...'}
        </Typography.Text>
      </div>
    </div>
  );
}
