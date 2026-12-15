import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const app = fs.readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../index.css', import.meta.url), 'utf8');

test('gallery flex regions allow nested scroll containers to shrink', () => {
  assert.match(app, /Main Body[\s\S]{0,300}min-h-0/);
  assert.match(app, /flex flex-1 min-h-0 min-w-0 overflow-hidden/);
  assert.match(app, /overflow-y-auto custom-scrollbar relative" onClick=\{\(\) => \{ closeContextMenu\(\); \}\}/);
});

test('advanced filters are exposed as an accessible expandable dialog', () => {
  assert.match(app, /aria-label="Advanced filters"[\s\S]{0,120}aria-expanded=\{showFilters\}/);
  assert.match(app, /role="dialog" aria-label="Advanced filters"/);
});

test('scrollbars remain visible and theme surfaces have explicit light and OLED handling', () => {
  assert.match(css, /\.custom-scrollbar::-webkit-scrollbar, ::-webkit-scrollbar \{ width: 9px; height: 9px; \}/);
  assert.match(css, /body\.theme-light, body\.theme-minimal \{ background-image: none; color-scheme: light; \}/);
  assert.match(css, /body\.theme-oled \{ background-image: none; color-scheme: dark; \}/);
});

test('list preview action is wired and metadata re-index performs real work', () => {
  assert.match(app, /onOpen=\{\(\) => setFullscreenImageId\(img\.id\)\}/);
  assert.match(app, /await extractComfyMetadata\(image\.file\)/);
  assert.doesNotMatch(app, /document\.body\.innerHTML/);
});

test('audio module does not instantiate Web Audio during import', () => {
  const sound = fs.readFileSync(new URL('../utils/soundUtils.ts', import.meta.url), 'utf8');
  assert.match(sound, /let audioContext: AudioContext \| null = null/);
  assert.match(sound, /if \(!AudioContextConstructor\) return null/);
});

test('refresh rebuilds preview URLs and releases old object URLs', () => {
  assert.match(app, /if \(image\.url\) URL\.revokeObjectURL\(image\.url\)/);
  assert.match(app, /url: URL\.createObjectURL\(image\.file\)/);
});


test('off-screen rendering setting accurately controls content-visibility instead of claiming DOM virtualization', () => {
  const types = fs.readFileSync(new URL('../types.ts', import.meta.url), 'utf8');
  const settings = fs.readFileSync(new URL('../components/Settings.tsx', import.meta.url), 'utf8');
  assert.match(types, /offscreenRendering: boolean/);
  assert.doesNotMatch(types, /virtualScrolling/);
  assert.match(app, /offscreenRendering=\{settings\.offscreenRendering\}/);
  assert.match(css, /\.gallery-media-card\.offscreen-rendering \{ content-visibility: auto;/);
  assert.match(settings, /does not remove gallery items from the DOM/);
});

test('remote access and persistent folder linking are not represented as working features without native support', () => {
  const settings = fs.readFileSync(new URL('../components/Settings.tsx', import.meta.url), 'utf8');
  const types = fs.readFileSync(new URL('../types.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(settings, /Listening on Tailscale interface/);
  assert.match(settings, /Remote access is not enabled in this build/);
  assert.doesNotMatch(settings, /Link Folder/);
  assert.doesNotMatch(types, /tailscaleShare|defaultOutputFolder|ssdSafeMode/);
});

test('image comparison supports both slider and side-by-side layouts and excludes self/video comparisons', () => {
  const viewer = fs.readFileSync(new URL('../components/ImageViewer.tsx', import.meta.url), 'utf8');
  assert.match(viewer, /comparisonType === 'side-by-side'/);
  assert.match(viewer, /setComparisonType\('side-by-side'\)/);
  assert.match(viewer, /candidate\.id !== image\.id && candidate\.type === 'image'/);
  assert.match(viewer, /i\.id === compareImageId && i\.id !== image\.id && i\.type === 'image'/);
});


test('command palette supports searchable commands and keyboard navigation without a new dependency', () => {
  const palette = fs.readFileSync(new URL('../components/CommandPalette.tsx', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  const pkg = fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8');
  assert.ok(palette.includes("event.key.toLowerCase() === 'k'"));
  assert.ok(palette.includes("event.key === 'ArrowDown'"));
  assert.ok(palette.includes("event.key === 'ArrowUp'"));
  assert.ok(palette.includes('role="dialog"'));
  assert.ok(palette.includes('No matching commands'));
  assert.ok(app.includes('<CommandPalette actions={'));
  assert.ok(app.includes("id: 'refresh-library'"));
  assert.ok(app.includes("id: 'reindex-metadata'"));
  assert.doesNotMatch(pkg, /"cmdk"|"kbar"|"command-palette"/);
});


test('theme mode and visual style are independent settings', () => {
  const types = fs.readFileSync(new URL('../types.ts', import.meta.url), 'utf8');
  const settings = fs.readFileSync(new URL('../components/Settings.tsx', import.meta.url), 'utf8');
  assert.match(types, /export type ThemeMode = 'light' \| 'dark' \| 'auto'/);
  assert.match(types, /export type VisualStyle = 'ios27' \| 'macos27' \| 'golden-gate' \| 'windows11' \| 'oled' \| 'minimal'/);
  assert.match(types, /themeMode: ThemeMode;[\s\S]{0,80}visualStyle: VisualStyle;/);
  assert.match(settings, /themeMode: 'light'/);
  assert.match(settings, /themeMode: 'dark'/);
  assert.match(settings, /themeMode: 'auto'/);
  assert.match(settings, /visualStyle: t\.id/);
  assert.doesNotMatch(app, /settings\.theme\b/);
  assert.doesNotMatch(settings, /settings\.theme\b/);
});

test('visual style catalog includes the requested modern platform identities', () => {
  const settings = fs.readFileSync(new URL('../components/Settings.tsx', import.meta.url), 'utf8');
  assert.match(settings, /label: 'iOS 27'/);
  assert.match(settings, /label: 'macOS 27 · Golden Gate'/);
  assert.doesNotMatch(settings, /id: 'golden-gate'/);
  assert.match(css, /body\.theme-macos27 \{[\s\S]*--style-accent: #e07a45/);
  assert.doesNotMatch(css, /theme-golden-gate/);
  assert.match(settings, /label: 'Windows 11'/);
  assert.match(settings, /label: 'True Black OLED'/);
  assert.match(settings, /label: 'Minimal'/);
  assert.match(app, /settings\.visualStyle === 'golden-gate' \? 'macos27' : settings\.visualStyle/);
  assert.match(app, /useGoldenGateAccent = activeVisualStyle === 'macos27' && settings\.primaryColor === 'blue'/);
  assert.match(app, /\? '#e07a45'/);
  assert.match(app, /linear-gradient\(135deg, #e98b58 0%, #c95f35 100%\)/);
  assert.match(app, /theme-\$\{activeVisualStyle\} mode-\$\{resolvedMode\}/);
});

test('glass controls and interactive glow reach the final rendered CSS rules', () => {
  assert.match(css, /rgba\(var\(--bg-panel\), var\(--ui-opacity, \.88\)\)/);
  assert.match(css, /var\(--ui-tint, 0\) \* 100%/);
  assert.match(css, /\.hover-glow:hover \{[\s\S]*box-shadow: 0 0 var\(--glow-strength/);
  assert.match(app, /'--ui-opacity': settings\.uiTransparency \/ 100/);
  assert.match(app, /'--ui-tint': settings\.uiTintStrength \/ 100/);
});

test('all six selectable gallery layouts have distinct hooks and mirrored panel resizing is preserved', () => {
  const settings = fs.readFileSync(new URL('../components/Settings.tsx', import.meta.url), 'utf8');
  for (const layout of ['right', 'left', 'modern', 'full', 'compact', 'minimal']) {
    assert.match(settings, new RegExp(`id: '${layout}'`));
  }
  assert.match(app, /layout-\$\{settings\.layout\}/);
  assert.match(css, /\.layout-full/);
  assert.match(css, /\.layout-compact/);
  assert.match(css, /\.layout-minimal/);
  assert.match(app, /\(settings\.layout === 'left' \|\| settings\.layout === 'reverse'\) \? 'left-0' : 'right-0'/);
  assert.match(app, /\(settings\.layout === 'left' \|\| settings\.layout === 'reverse'\) \? 'right-0' : 'left-0'/);
});
test('Windows 11 header avoids paint containment that can create a black compositing strip', () => {
  const headerRules = css.slice(css.indexOf('/* Windows 11 / WebView2 header stability.'), css.indexOf('/* Settings layout diagrams'));
  assert.match(headerRules, /background-color: rgb\(var\(--bg-panel\)\)/);
  assert.match(headerRules, /border-bottom: 1px solid var\(--border-color\)/);
  assert.doesNotMatch(headerRules, /contain:\s*paint|backface-visibility|isolation:\s*isolate/);
  assert.match(headerRules, /box-shadow:\s*none/);
});

test('theme RGB card tokens are consumed as valid CSS colors and preserve body backgrounds', () => {
  assert.doesNotMatch(app, /bg-\[var\(--bg-card\)\]/);
  assert.match(app, /bg-\[rgb\(var\(--bg-card\)\)\]/);
  assert.match(app, /bg-transparent overflow-hidden/);
});


test('primary color swatches clip gradient fills to circular surfaces', () => {
  const settings = fs.readFileSync(new URL('../components/Settings.tsx', import.meta.url), 'utf8');
  const css = fs.readFileSync(new URL('../index.css', import.meta.url), 'utf8');
  assert.match(settings, /primary-color-swatch__fill/);
  assert.match(settings, /aria-pressed=\{settings\.primaryColor === c\.id\}/);
  assert.match(css, /\.primary-color-swatch__fill[\s\S]*border-radius:\s*50%/);
  assert.match(css, /\.primary-color-swatch\s*\{[\s\S]*overflow:\s*hidden/);
});

test('gallery layout choices have visible, distinct workspace previews', () => {
  const settings = fs.readFileSync(new URL('../components/Settings.tsx', import.meta.url), 'utf8');
  const css = fs.readFileSync(new URL('../index.css', import.meta.url), 'utf8');
  assert.match(settings, /gallery-layout-preview--\$\{l\.id\}/);
  for (const layout of ['modern', 'full', 'compact', 'minimal', 'reverse']) {
    assert.ok(css.includes(`.gallery-layout-preview--${layout}`), `missing preview styling for ${layout}`);
  }
  assert.match(settings, /aria-pressed=\{settings\.layout === l\.id\}/);
});


test('sidebar resizing calculates widths correctly in mirrored and standard layouts', () => {
  assert.match(app, /const isMirroredLayout = settings\.layout === 'left' \|\| settings\.layout === 'reverse'/);
  assert.match(app, /const width = isMirroredLayout \? window\.innerWidth - e\.clientX : e\.clientX/);
  assert.match(app, /const width = isMirroredLayout \? e\.clientX : window\.innerWidth - e\.clientX/);
  assert.match(app, /\}, \[settings\.layout\]\);/);
});

test('Settings avoids nested backdrop filtering and its animated transform layer', () => {
  const settings = fs.readFileSync(new URL('../components/Settings.tsx', import.meta.url), 'utf8');
  assert.match(settings, /<div className="h-full flex flex-col bg-transparent">/);
  assert.doesNotMatch(settings, /h-full flex flex-col animate-in slide-in-from-right backdrop-blur-3xl/);
});
