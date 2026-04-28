import { Segmented } from 'antd';
import { useSettingsStore } from '../store';

const options = [
  { label: '跟随系统', value: 'system' },
  { label: '浅色', value: 'light' },
  { label: '深色', value: 'dark' },
];

export function ThemeSwitcher() {
  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);

  return (
    <Segmented
      options={options}
      value={theme}
      onChange={(val) => setTheme(val as 'system' | 'light' | 'dark')}
      size="small"
    />
  );
}
