import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseComfyMetadata } from '../utils/fileHelpers.ts';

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


test('modular ComfyUI API prompt extracts Flux.2 Klein generation fields', () => {
  const prompt = 'A photograph of a busy scene of people walking in front of a train during rush hour.';
  const metadata = parseComfyMetadata({
    noise: { class_type: 'RandomNoise', inputs: { noise_seed: 432262096973490 } },
    guider: { class_type: 'CFGGuider', inputs: { cfg: 1 } },
    schedule: { class_type: 'Flux2Scheduler', inputs: { steps: 20, width: 1024, height: 1024 } },
    sampler: { class_type: 'KSamplerSelect', inputs: { sampler_name: 'euler' } },
    text: { class_type: 'PrimitiveStringMultiline', inputs: { value: prompt } },
    model: { class_type: 'UNETLoader', inputs: { unet_name: 'flux-2-klein-9b-nvfp4.safetensors' } }
  });

  assert.equal(metadata.seed, 432262096973490);
  assert.equal(metadata.cfg, 1);
  assert.equal(metadata.steps, 20);
  assert.equal(metadata.sampler, 'euler');
  assert.equal(metadata.resolution, '1024x1024');
  assert.equal(metadata.model, 'flux-2-klein-9b-nvfp4.safetensors');
  assert.equal(metadata.positive, prompt);
  assert.equal(metadata.negative, '');
});

test('modular ComfyUI API metadata resolves linked latent width and height nodes', () => {
  const metadata = parseComfyMetadata({
    latent: {
      class_type: 'EmptyFlux2LatentImage',
      inputs: { width: ['width-node', 0], height: ['height-node', 0], batch_size: 1 }
    },
    'width-node': { class_type: 'PrimitiveInt', inputs: { value: 1024 } },
    'height-node': { class_type: 'PrimitiveInt', inputs: { value: 768 } }
  });

  assert.equal(metadata.resolution, '1024x768');
});

test('classic KSampler API metadata remains supported', () => {
  const metadata = parseComfyMetadata({
    sampler: {
      class_type: 'KSampler',
      inputs: { seed: 12345, steps: 30, cfg: 7, sampler_name: 'dpmpp_2m', scheduler: 'karras' }
    }
  });

  assert.equal(metadata.seed, 12345);
  assert.equal(metadata.steps, 30);
  assert.equal(metadata.cfg, 7);
  assert.equal(metadata.sampler, 'dpmpp_2m');
  assert.equal(metadata.scheduler, 'karras');
});

test('workflow subgraph widgets are included when parsing modular ComfyUI graphs', () => {
  const metadata = parseComfyMetadata({
    nodes: [],
    definitions: {
      subgraphs: [{
        nodes: [
          { type: 'RandomNoise', widgets_values: [987654321] },
          { type: 'CFGGuider', widgets_values: [1.25] },
          { type: 'Flux2Scheduler', widgets_values: [24, 1024, 1024] },
          { type: 'KSamplerSelect', widgets_values: ['euler'] },
          { type: 'PrimitiveStringMultiline', widgets_values: ['A cinematic train station photograph.'] }
        ]
      }]
    }
  });

  assert.equal(metadata.seed, 987654321);
  assert.equal(metadata.cfg, 1.25);
  assert.equal(metadata.steps, 24);
  assert.equal(metadata.sampler, 'euler');
  assert.equal(metadata.positive, 'A cinematic train station photograph.');
});


test('large gallery and explorer use measured viewport virtualization with stable media identity', () => {
  const virtualized = fs.readFileSync(new URL('../components/VirtualizedGallery.tsx', import.meta.url), 'utf8');
  const pkg = fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8');
  assert.match(app, /<VirtualizedGalleryGrid[\s\S]{0,250}items=\{filteredImages\}/);
  assert.match(app, /<VirtualizedExplorerList[\s\S]{0,180}items=\{filteredImages\}/);
  assert.match(virtualized, /useVirtualizer/);
  assert.match(virtualized, /laneAssignmentMode: 'measured'/);
  assert.match(virtualized, /const laneGapOffset = gap \/ laneCount/);
  assert.match(virtualized, /gallery-grid-layout gallery-grid-\$\{layout\} p-6 pb-24/);
  assert.match(virtualized, /virtualItem\.lane \* laneGapOffset/);
  assert.match(virtualized, /const getScrollMargin =/);
  assert.match(virtualized, /useLayoutEffect/);
  assert.match(virtualized, /useState\(0\)/);
  assert.match(virtualized, /setScrollMargin\(getScrollMargin\(/);
  assert.match(virtualized, /scrollMargin,/);
  assert.match(virtualized, /virtualItem\.start - scrollMargin/);
  assert.match(virtualized, /overscan:/);
  assert.match(virtualized, /getItemKey/);
  assert.match(virtualized, /data-virtualized-grid/);
  assert.match(virtualized, /data-virtualized-list/);
  assert.match(pkg, /"@tanstack\/react-virtual"/);
  assert.doesNotMatch(app, /filteredImages\.map\(img => \(/);
});
