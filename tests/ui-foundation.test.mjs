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
  assert.match(app, /aria-label="Advanced filters"[\\s\\S]{0,120}aria-expanded=\{showFilters\}/);
  assert.match(app, /role="dialog" aria-label="Advanced filters"/);
});

test('scrollbars remain visible and theme surfaces have explicit light and OLED handling', () => {
  assert.match(css, /\.custom-scrollbar::-webkit-scrollbar, ::-webkit-scrollbar \{ width: 9px; height: 9px; \}/);
  assert.match(css, /body\.theme-light, body\.theme-minimal \{ background-image: none; color-scheme: light; \}/);
  assert.match(css, /body\.theme-oled \{ background-image: none; color-scheme: dark; \}/);
});
