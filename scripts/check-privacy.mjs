import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const sourceRoots = ['App.tsx', 'index.tsx', 'types.ts', 'components', 'utils', 'src-tauri/src'];
const sourceExtensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.rs']);
const forbiddenPatterns = [
  [/\\bgtag\\s*\\(/i, 'Google Analytics call'],
  [/\\bga\\s*\\(/i, 'Google Analytics call'],
  [/\\bfbq\\s*\\(/i, 'Meta Pixel call'],
  [/\\bclarity\\s*\\(/i, 'Microsoft Clarity call'],
  [/\\bsendBeacon\\s*\\(/i, 'beacon tracking API'],
  [/\\bXMLHttpRequest\\b/i, 'raw XHR network API'],
  [/\\bWebSocket\\s*\\(/i, 'WebSocket network API'],
  [/\\bEventSource\\s*\\(/i, 'server-sent events API'],
  [/\\b(localStorage|sessionStorage)\\.(setItem|removeItem|clear)\\s*\\(/i, 'persistent browser-storage write'],
  [/\bconsole\s*\.\s*(?:log|info|warn|error|debug|trace|dir|table|group|groupCollapsed|groupEnd|time|timeEnd|count|assert)\s*\(/i, 'runtime console logging'],
  [/\b(?:println|eprintln|dbg)\s*!/i, 'Rust standard-output/debug logging'],
  [/\b(?:tracing|log)::(?:trace|debug|info|warn|error)\s*!/i, 'Rust logging macro'],
  [/\b(?:env_logger|pretty_env_logger|tracing_subscriber)::?/i, 'Rust logging initialization']
];
const trackingPackages = /^(?:@sentry\/|sentry|posthog-js|@segment\/|analytics|mixpanel-browser|@amplitude\/|hotjar|clarity-js|react-ga|react-ga4|@google-analytics\/)/i;
const loggingPackages = /^(?:log|tracing|tracing-subscriber|env_logger|pretty_env_logger|fern|flexi_logger|log4rs|slog|slog-term|slog-async)$/i;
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
  if (loggingPackages.test(name)) failures.push(`package.json: logging dependency ${name}`);
}
const cargo = fs.readFileSync(path.join(root, 'src-tauri/Cargo.toml'), 'utf8');
for (const line of cargo.split(/\r?\n/)) {
  const dependency = line.match(/^\s*([A-Za-z0-9_-]+)\s*=/)?.[1];
  if (dependency && loggingPackages.test(dependency)) failures.push(`src-tauri/Cargo.toml: logging dependency ${dependency}`);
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
  process.stderr.write(`Privacy/offline guard failed: ${failures.join('; ')}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write('Privacy/offline guard passed.\n');
}
