# Terminal Font Settings

## Overview

Add font family and font size configuration for the integrated terminal. Settings persist in SQLite, apply reactively without terminal rebuild, and are exposed in the Settings Drawer.

## Requirements

- **Font selection**: Dropdown of ~10 popular monospace fonts, each rendered in its own typeface for preview
- **Font size**: Slider (10-24px, step 1) + InputNumber, linked bidirectionally
- **Persistence**: `terminal_font` and `terminal_font_size` keys in `settings` table
- **Reactivity**: Changes apply to active terminal immediately via `term.options` — no rebuild
- **Defaults**: `"Cascadia Code"` / `14` (matching current hardcoded values)

## Architecture

### Data Layer

`src/features/settings/store.ts`:

```typescript
// New state fields
terminalFont: string;        // default "Cascadia Code"
terminalFontSize: number;    // default 14

// New actions
setTerminalFont: (font: string) => Promise<void>;
setTerminalFontSize: (size: number) => Promise<void>;
```

`loadSettings` reads `terminal_font` and `terminal_font_size` from `config_get_all`.

Persisted via existing `config_set` command (no backend changes needed).

### Constants

`src/features/terminal/config.ts` — add `MONOSPACE_FONTS` list:

```typescript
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
```

### UI Layer

`src/App.tsx` — Settings Drawer, new "Terminal" section after "Behavior":

- **Font Select**: `Select` with `MONOSPACE_FONTS` options, each `Option` styled with `fontFamily: option.value`. Bound to `terminalFont` / `setTerminalFont`.
- **Font Size**: `Slider` (min=10, max=24, step=1) + `InputNumber` side by side. Bound to `terminalFontSize` / `setTerminalFontSize`.

### Terminal Application Layer

`src/features/terminal/hooks/useTerminalInstance.ts`:

- Read `terminalFont` and `terminalFontSize` from `useSettingsStore`
- Pass to `new Terminal({ ...TERMINAL_CONFIG, fontFamily: terminalFont, fontSize: terminalFontSize })`
- Add reactive `useEffect` (same pattern as theme):
  ```typescript
  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.fontFamily = terminalFont;
      termRef.current.options.fontSize = terminalFontSize;
    }
  }, [terminalFont, terminalFontSize]);
  ```

`src/features/terminal/config.ts`:

- `TERMINAL_CONFIG` stays as fallback defaults (remove hardcoded `fontSize`/`fontFamily` only if store provides them at creation time)

## Files Modified

| File | Change |
|------|--------|
| `src/features/settings/store.ts` | Add `terminalFont`, `terminalFontSize`, `setTerminalFont`, `setTerminalFontSize` |
| `src/features/terminal/config.ts` | Add `MONOSPACE_FONTS` constant |
| `src/features/terminal/hooks/useTerminalInstance.ts` | Read font/size from store, reactive update |
| `src/App.tsx` | Add Terminal section in Settings Drawer |

## No Backend Changes

All settings use existing `config_set`/`config_get_all` SQLite key-value store. No new Rust commands or migrations needed.

## Verification

1. `npm run build` passes
2. Settings Drawer shows Terminal section with font dropdown and size slider
3. Changing font/size updates active terminal immediately
4. Settings persist across app restart
5. Default values match current behavior (Cascadia Code, 14px)
