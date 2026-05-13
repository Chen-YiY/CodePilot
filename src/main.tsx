/* eslint-disable react-refresh/only-export-components */
import React from 'react';
import ReactDOM from 'react-dom/client';
import { ConfigProvider, theme as antTheme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import App from './App';
import { useSettingsStore } from './features/settings/store';
import './styles/globals.css';

function ThemedApp() {
  const themeMode = useSettingsStore((s) => s.theme);
  const isDark =
    themeMode === 'dark' ||
    (themeMode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: isDark ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm,
        token: {
          borderRadius: 6,
          ...(isDark
            ? {
                colorBgBase: '#1a1a1a',
                colorBgContainer: '#1a1a1a',
                colorBgElevated: '#242424',
                colorBgLayout: '#141414',
                colorBorder: '#333333',
                colorBorderSecondary: '#2a2a2a',
                colorText: '#e0e0e0',
                colorTextSecondary: '#999999',
                colorPrimary: '#4a9eff',
              }
            : {}),
        },
      }}
    >
      <App />
    </ConfigProvider>
  );
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ThemedApp />
  </React.StrictMode>,
);
