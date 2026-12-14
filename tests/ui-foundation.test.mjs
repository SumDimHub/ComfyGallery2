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


test('metadata inspector exposes bounded copy and JSON export actions without background parsing', () => {
  const app = fs.readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  assert.match(app, /handleCopyMetadataText = async/);
  assert.match(app, /value\.length > 1024 \* 1024/);
  assert.match(app, /content\.length > 16 \* 1024 \* 1024/);
  assert.match(app, /Copy positive/);
  assert.match(app, /Copy negative/);
  assert.match(app, /Copy metadata/);
  assert.match(app, /Export JSON/);
  assert.match(app, /URL\.revokeObjectURL\(url\)/);
  assert.match(app, /useMemo\(\(\) => \{[\s\S]{0,300}parseComfyMetadata/);
});


test('ComfyUI metadata parser supports classic and modular sampler graphs', () => {
  const helpers = fs.readFileSync(new URL('../utils/fileHelpers.ts', import.meta.url), 'utf8');
  assert.match(helpers, /type === 'ksampler' \|\| type === 'ksampleradvanced'/);
  assert.match(helpers, /includes\('randomnoise'\)/);
  assert.match(helpers, /includes\('cfgguider'\)/);
  assert.match(helpers, /includes\('flux2scheduler'\)/);
  assert.match(helpers, /includes\('ksamplerselect'\)/);
  assert.match(helpers, /definitions\?\.subgraphs/);
  assert.match(helpers, /includes\('primitivestring'\)/);
  assert.match(helpers, /Only populate negative when a second distinct text value is actually present/);
});
