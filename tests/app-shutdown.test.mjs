import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const app = fs.readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const native = fs.readFileSync(new URL('../src-tauri/src/lib.rs', import.meta.url), 'utf8');

test('power transition invokes the native Tauri shutdown command', () => {
  assert.match(app, /import \{ invoke \} from '@tauri-apps\/api\/core'/);
  assert.match(app, /await invoke\('shutdown_app'\)/);
  assert.match(app, /shutdownStartedRef\.current/);
  assert.match(native, /#\[tauri::command\]\s*fn shutdown_app\(app: tauri::AppHandle\)/);
  assert.match(native, /app\.exit\(0\)/);
  assert.match(native, /generate_handler!\[[^\]]*\bshutdown_app\b[^\]]*\]/);
  assert.doesNotMatch(app, /window\.close\(\)/);
  assert.ok(app.includes('URL.revokeObjectURL(image.url)'));
  assert.match(app, /useReducedMotion/);
});

test('power button releases gallery object URLs before starting shutdown', () => {
  const revokeIndex = app.indexOf('URL.revokeObjectURL(image.url)');
  const shutdownIndex = app.indexOf('setIsShutdown(true)');
  assert.notEqual(revokeIndex, -1);
  assert.notEqual(shutdownIndex, -1);
  assert.ok(revokeIndex < shutdownIndex);
});

test('exit screen uses truthful, concise workspace shutdown messaging', () => {
  assert.match(app, /Closing your creative workspace/);
  assert.match(app, /Preparing application exit/);
  assert.match(app, /Releasing media previews/);
  assert.match(app, /Closing ComfyGallery/);
  assert.doesNotMatch(app, /Syncing library databases|Releasing GPU resources|Closing secure session|System halted/);
});