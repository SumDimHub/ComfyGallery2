import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const sourceRoots = ['App.tsx', 'index.tsx', 'components', 'utils'];
const sourceExtensions = new Set(['.ts', '.tsx', '.js', '.jsx']);
const forbiddenPatterns = [
  [/\bgtag\s*\(/i, 'Google Analytics call'],
  [/\bga\s*\(/i, 'Google Analytics call'],
  [/\bfbq\s*\(/i, 'Meta Pixel call'],
  [/\bclarity\s*\(/i, 'Microsoft Clarity call'],
  [/\bsendBeacon\s*\(/i, 'beacon tracking API'],
  [/\bXMLHttpRequest\b/i, 'raw XHR network API'],
  [/\bWebSocket\s*\(/i, 'WebSocket network API'],
  [/\bEventSource\s*\(/i, 'server-sent events API'],
  [/\b(localStorage|sessionStorage)\.(setItem|removeItem|clear)\s*\(/i, 'persistent browser storage write']
];
const trackingPackages = /^(?:@sentry\/|sentry|posthog-js|@segment\/|analytics|mixpanel-browser|@amplitude\/|hotjar|clarity-js|react-ga|react-ga4|@google-analytics\/)/i;
const failures = [];
const walk = (entry) => {
  const stat = fs.statSync(entry);
  if (stat.isDirectory()) {
    for (const name of fs.readdirSync(entry)) walk(path.join(entry, name));
    return;
  }
  if (!sourceExtensions.has(path.extname(entry))) return;
  const content = fs.readFileSync(entry, 'utf8');
  for (const [pattern, label] of forbiddenPatterns) {
    if (pattern.test(content)) failures.push(`${path.relative(root, entry)}: ${label}`);
  }
};
for (const entry of sourceRoots) if (fs.existsSync(path.join(root, entry))) walk(path.join(root, entry));
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
for (const name of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) {
  if (trackingPackages.test(name)) failures.push(`package.json: tracking dependency ${name}`);
}
const config = JSON.parse(fs.readFileSync(path.join(root, 'src-tauri/tauri.conf.json'), 'utf8'));
const csp = config.app?.security?.csp ?? '';
const connect = csp.match(/connect-src ([^;]+)/)?.[1] ?? '';
if (!connect) failures.push('tauri.conf.json: missing restrictive connect-src CSP');
for (const directive of ["object-src 'none'", "frame-src 'none'", "base-uri 'none'", "form-action 'none'"]) {
  if (!csp.split(';').some((part) => part.trim() === directive)) failures.push(`tauri.conf.json: missing CSP directive ${directive}`);
}
if (/https?:\/\/(?!localhost(?::\d+)?\b|ipc\.localhost\b|asset\.localhost\b)[^\s;]+/i.test(connect)) {
  failures.push(`tauri.conf.json: remote connect-src origin found: ${connect}`);
}
if (failures.length) {
  console.error('Privacy/offline guard failed:');
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}
console.log('Privacy/offline guard passed: no known tracking SDKs/APIs, persistent browser-storage writes, or remote CSP connection origins.');
