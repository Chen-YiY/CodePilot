import { Dropdown, Typography, Input, Modal, message } from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  FileTextOutlined,
  FileMarkdownOutlined,
  CodeOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { useState, useCallback, useMemo, memo } from 'react';
import type { Session } from '../store';
import { useSessionStore } from '../store';
import { formatRelativeTime } from '../utils/formatRelativeTime';

interface SessionCardProps {
  session: Session;
  isActive: boolean;
  isOpen: boolean;
  onClick: () => void;
  onDelete: () => void;
}

function exportToFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function buildMarkdown(session: Session): string {
  const lines = [`# ${session.title}`, ''];
  if (session.project_path) lines.push(`项目路径: ${session.project_path}`, '');
  if (session.cli_args) lines.push(`CLI 参数: ${session.cli_args}`, '');
  lines.push(`创建时间: ${session.created_at}`, '');
  lines.push(`更新时间: ${session.updated_at}`, '');
  if (session.terminal_buffer) {
    lines.push('---', '', '## 终端输出', '', '```', session.terminal_buffer, '```');
  }
  return lines.join('\n');
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildHtml(session: Session): string {
  const buffer = session.terminal_buffer
    ? `<h2>终端输出</h2><pre>${escapeHtml(session.terminal_buffer)}</pre>`
    : '';
  const title = escapeHtml(session.title);
  const projectPath = session.project_path ? escapeHtml(session.project_path) : null;
  const createdAt = escapeHtml(session.created_at);
  const updatedAt = escapeHtml(session.updated_at);
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${title}</title>
<style>body{font-family:system-ui;max-width:800px;margin:40px auto;padding:0 20px;color:#333}pre{background:#f5f5f5;padding:12px;border-radius:6px;overflow-x:auto;font-size:13px}meta{color:#888;font-size:13px}</style>
</head><body>
<h1>${title}</h1>
<p class="meta">${projectPath ? `项目: ${projectPath}<br>` : ''}创建: ${createdAt} | 更新: ${updatedAt}</p>
${buffer}
</body></html>`;
}

function buildJson(session: Session): string {
  return JSON.stringify(
    {
      id: session.id,
      title: session.title,
      project_path: session.project_path,
      cli_args: session.cli_args,
      is_favorite: session.is_favorite,
      created_at: session.created_at,
      updated_at: session.updated_at,
      terminal_buffer: session.terminal_buffer,
    },
    null,
    2,
  );
}

export const SessionCard = memo(function SessionCard({ session, isActive, isOpen, onClick, onDelete }: SessionCardProps) {
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const updateSession = useSessionStore((s) => s.updateSession);

  const handleRename = useCallback(async () => {
    const newTitle = renameValue.trim();
    if (newTitle && newTitle !== session.title) {
      await updateSession(session.id, { title: newTitle });
      message.success('已重命名');
    }
    setRenameOpen(false);
  }, [renameValue, session.id, session.title, updateSession]);

  const openRename = useCallback(() => {
    setRenameValue(session.title);
    setRenameOpen(true);
  }, [session.title]);

  const handleExport = useCallback(
    (format: 'md' | 'html' | 'json') => {
      const safeName = session.title.replace(/[/\\?%*:|"<>]/g, '_');
      if (format === 'md') {
        exportToFile(buildMarkdown(session), `${safeName}.md`, 'text/markdown;charset=utf-8');
      } else if (format === 'html') {
        exportToFile(buildHtml(session), `${safeName}.html`, 'text/html;charset=utf-8');
      } else {
        exportToFile(buildJson(session), `${safeName}.json`, 'application/json;charset=utf-8');
      }
      message.success(`已导出 ${format.toUpperCase()}`);
    },
    [session],
  );

  const contextMenuItems: MenuProps['items'] = useMemo(() => [
    { key: 'rename', icon: <EditOutlined />, label: '重命名', onClick: openRename },
    { type: 'divider' },
    {
      key: 'export-md',
      icon: <FileMarkdownOutlined />,
      label: '导出 Markdown',
      onClick: () => handleExport('md'),
    },
    {
      key: 'export-html',
      icon: <FileTextOutlined />,
      label: '导出 HTML',
      onClick: () => handleExport('html'),
    },
    {
      key: 'export-json',
      icon: <CodeOutlined />,
      label: '导出 JSON',
      onClick: () => handleExport('json'),
    },
    { type: 'divider' },
    { key: 'delete', icon: <DeleteOutlined />, label: '删除', danger: true, onClick: onDelete },
  ], [openRename, handleExport, onDelete]);

  return (
    <>
      <Dropdown menu={{ items: contextMenuItems }} trigger={['contextMenu']}>
        <div
          className={`flex items-center gap-2 px-3 py-2 cursor-pointer rounded-md mx-2 mb-0.5 transition-colors ${
            isActive
              ? 'bg-blue-50 dark:bg-blue-900/30 border-l-2 border-blue-500'
              : 'hover:bg-gray-100 dark:hover:bg-gray-800'
          }`}
          onClick={onClick}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isOpen ? 'bg-green-500' : 'bg-green-500/40'}`}
          />
          {session.color && (
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: session.color }}
            />
          )}
          <div className="flex-1 min-w-0">
            <Typography.Text
              className="!text-sm block truncate"
              ellipsis={{ tooltip: session.title }}
            >
              {session.title}
            </Typography.Text>
            <Typography.Text type="secondary" className="!text-xs">
              {formatRelativeTime(session.updated_at)}
            </Typography.Text>
          </div>
          {session.is_favorite && <span className="text-yellow-400 text-xs flex-shrink-0">★</span>}
        </div>
      </Dropdown>
      <Modal
        title="重命名会话"
        open={renameOpen}
        onOk={handleRename}
        onCancel={() => setRenameOpen(false)}
        okText="确认"
        destroyOnHidden
      >
        <Input
          value={renameValue}
          onChange={(e) => setRenameValue(e.target.value)}
          autoFocus
          onPressEnter={handleRename}
        />
      </Modal>
    </>
  );
});
