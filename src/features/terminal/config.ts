import type { ITerminalOptions } from '@xterm/xterm';

/** xterm.js 共享终端配置 */
export const TERMINAL_CONFIG: ITerminalOptions = {
  fontSize: 14,
  fontFamily: '"Cascadia Code", "Fira Code", "JetBrains Mono", Consolas, monospace',
  cursorBlink: true,
  scrollback: 10000,
  convertEol: true,
};

/** 预置等宽字体列表 */
export const MONOSPACE_FONTS = [
  'Cascadia Code',
  'Fira Code',
  'JetBrains Mono',
  'Source Code Pro',
  'Consolas',
  'Monaco',
  'Menlo',
  'Ubuntu Mono',
  'DejaVu Sans Mono',
  'Liberation Mono',
];
