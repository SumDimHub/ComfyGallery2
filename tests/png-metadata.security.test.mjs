import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { deflateSync } from 'node:zlib';

const require = createRequire(import.meta.url);
const typescript = require('typescript');
const ts = typescript.default ?? typescript;
const source = await readFile(new URL('../utils/fileHelpers.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }
}).outputText
  .replace(/^import .* from ['"]\.\.\/types['"];?\s*$/gm, '')
  .replace(/^import .* from ['"]jszip['"];?\s*$/gm, '');
const { extractComfyMetadata } = await import(
  'data:text/javascript;base64,' + Buffer.from(compiled).toString('base64')
);

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const chunk = (type, data) => {
  const payload = Buffer.from(data);
  const header = Buffer.alloc(8);
  header.writeUInt32BE(payload.length, 0);
  header.write(type, 4, 4, 'ascii');
  return Buffer.concat([header, payload, Buffer.alloc(4)]);
};
const png = (...chunks) => new File(
  [SIGNATURE, ...chunks, chunk('IEND', Buffer.alloc(0))],
  'fixture.png',
  { type: 'image/png' }
);
const textChunk = (keyword, value) => chunk('tEXt', Buffer.concat([
  Buffer.from(keyword, 'latin1'), Buffer.from([0]), Buffer.from(value, 'utf8')
]));

test('extracts valid ComfyUI prompt JSON from PNG text metadata', async () => {
  const prompt = { '1': { class_type: 'KSampler', inputs: { steps: 24 } } };
  const result = await extractComfyMetadata(png(textChunk('prompt', JSON.stringify(prompt))));
  assert.deepEqual(result.prompt, prompt);
});

test('extracts valid ComfyUI workflow JSON from PNG text metadata', async () => {
  const workflow = { nodes: [{ id: 1, type: 'CheckpointLoaderSimple' }] };
  const result = await extractComfyMetadata(png(textChunk('workflow', JSON.stringify(workflow))));
  assert.deepEqual(result.workflow, workflow);
});

test('ignores invalid PNG signatures', async () => {
  const file = new File([Buffer.from('not a png file')], 'fake.png', { type: 'image/png' });
  assert.deepEqual(await extractComfyMetadata(file), {});
});

test('ignores truncated PNG chunks without throwing', async () => {
  const header = Buffer.alloc(8);
  header.writeUInt32BE(1024, 0);
  header.write('tEXt', 4, 4, 'ascii');
  const file = new File([SIGNATURE, header, Buffer.from('short')], 'truncated.png');
  assert.deepEqual(await extractComfyMetadata(file), {});
});

test('ignores malformed JSON embedded in an otherwise valid text chunk', async () => {
  const result = await extractComfyMetadata(png(textChunk('prompt', '{"nodes":')));
  assert.deepEqual(result, {});
});

test('ignores metadata chunks larger than the 16 MiB per-chunk limit', async () => {
  const header = Buffer.alloc(8);
  header.writeUInt32BE(16 * 1024 * 1024 + 1, 0);
  header.write('tEXt', 4, 4, 'ascii');
  const file = new File([SIGNATURE, header], 'oversized-chunk.png');
  assert.deepEqual(await extractComfyMetadata(file), {});
});

test('stops decompression when expanded metadata exceeds 16 MiB', async () => {
  const expanded = Buffer.alloc(16 * 1024 * 1024 + 1, 0x20);
  const compressed = deflateSync(expanded);
  const payload = Buffer.concat([
    Buffer.from('prompt', 'latin1'), Buffer.from([0, 0]), compressed
  ]);
  const result = await extractComfyMetadata(png(chunk('zTXt', payload)));
  assert.deepEqual(result, {});
});
