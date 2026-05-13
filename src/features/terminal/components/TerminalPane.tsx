import { useRef, useState, useCallback } from 'react';
import { useAppStore } from '../../../stores/appStore';
import { useTerminalInstance } from '../hooks/useTerminalInstance';
import { usePtyBridge } from '../hooks/usePtyBridge';
import { useTerminalClipboard } from '../hooks/useTerminalClipboard';

export function TerminalPane() {
  const activeSessionId = useAppStore((s) => s.activeSessionId);
  const containerRef = useRef<HTMLDivElement>(null);
  const [debugInfo, setDebugInfo] = useState('');

  // 稳定 onError 引用，避免子 hook effect 重复执行
  const onError = useCallback((msg: string) => setDebugInfo(msg), []);

  // 1. Terminal 生命周期：创建 xterm 实例、加载 addon、应用主题
  const { termRef, fitAddonRef } = useTerminalInstance(containerRef, activeSessionId);

  // 2. PTY 生命周期：spawn、数据桥接、resize、Claude CLI 启动、handle 注册
  const ptyWriteRef = usePtyBridge({
    sessionId: activeSessionId ?? '',
    termRef,
    fitAddonRef,
    containerRef,
    onError,
  });

  // 3. 剪贴板处理：Ctrl+C/V、右键复制
  useTerminalClipboard(termRef, ptyWriteRef, containerRef);

  // 无活跃会话时显示占位
  if (!activeSessionId) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          color: 'var(--cp-text-muted)',
        }}
      >
        选择或创建会话以开始
      </div>
    );
  }

  return (
    <div
      style={{
        flex: '1 1 0%',
        minHeight: 0,
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div ref={containerRef} style={{ flex: 1, minHeight: 0 }} />
      {debugInfo && (
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            background: 'rgba(0,0,0,0.85)',
            color: '#ff9800',
            fontSize: 12,
            fontFamily: 'monospace',
            padding: '6px 10px',
            zIndex: 100,
            whiteSpace: 'pre-wrap',
          }}
        >
          {debugInfo}
        </div>
      )}
    </div>
  );
}
