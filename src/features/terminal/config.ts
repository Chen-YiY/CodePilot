import type { ITerminalOptions } from '@xterm/xterm';

/** xterm.js 共享终端配置 */
export const TERMINAL_CONFIG: ITerminalOptions = {
  fontSize: 14,
  fontFamily: '"Cascadia Code", "Fira Code", "JetBrains Mono", Consolas, monospace',
  cursorBlink: true,
  scrollback: 10000,
  convertEol: true,
};
