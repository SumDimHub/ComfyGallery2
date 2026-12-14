import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const app = fs.readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const native = fs.readFileSync(new URL('../src-tauri/src/lib.rs', import.meta.url), 'utf8');

test('power button requests native Tauri process shutdown', () => {
  assert.match(app, /import \{ invoke \} from '@tauri-apps\/api\/core'/);
  assert.match(app, /await invoke\('shutdown_app'\)/);
  assert.match(app, /isShuttingDownRef\.current/);
  assert.doesNotMatch(app, /ShutdownScreen|window\.close\(\)/);
  assert.match(native, /#\[tauri::command\]\s*fn shutdown_app\(app: tauri::AppHandle\)/);
  assert.match(native, /app\.exit\(0\)/);
  assert.match(native, /std::thread::sleep\(std::time::Duration::from_millis\(750\)\)/);
  assert.match(native, /std::process::exit\(0\)/);
  assert.match(native, /generate_handler!\[shutdown_app\]/);
});

test('power button releases gallery object URLs before native exit', () => {
  const revokeIndex = app.indexOf('URL.revokeObjectURL(image.url)');
  const exitIndex = app.indexOf("await invoke('shutdown_app')");
  assert.notEqual(revokeIndex, -1);
  assert.notEqual(exitIndex, -1);
  assert.ok(revokeIndex < exitIndex);
});
