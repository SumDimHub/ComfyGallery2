import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';

const source = await readFile(new URL('../utils/fileHelpers.ts', import.meta.url), 'utf8');
const testModuleUrl = new URL('../utils/.fileHelpers.security-test.ts', import.meta.url);
await writeFile(
  testModuleUrl,
  source.replace(/^import .* from ['"]\.\.\/types['"];?\s*$/m, ''),
  'utf8'
);
let extractComfyMetadata, isImage, isVideo;
try {
  ({ extractComfyMetadata, isImage, isVideo } = await import(testModuleUrl.href));
} finally {
  await unlink(testModuleUrl);
}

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
const ztxtChunk = (keyword, value, method = 0) => chunk('zTXt', Buffer.concat([
  Buffer.from(keyword, 'latin1'), Buffer.from([0, method]),
  deflateSync(Buffer.from(value, 'utf8'))
]));
const itxtChunk = (keyword, value, compressed = false) => chunk('iTXt', Buffer.concat([
  Buffer.from(keyword, 'latin1'), Buffer.from([0, compressed ? 1 : 0, 0, 0, 0]),
  compressed ? deflateSync(Buffer.from(value, 'utf8')) : Buffer.from(value, 'utf8')
]));

test('accepts only the configured image and video filename extensions', () => {
  for (const name of ['photo.png', 'photo.JPG', 'photo.webp', 'photo.avif', 'photo.gif']) {
    assert.equal(isImage(new File([], name)), true, name);
  }
  for (const name of ['clip.mp4', 'clip.WEBM', 'clip.mov', 'clip.m4v', 'clip.ogv', 'clip.ogg']) {
    assert.equal(isVideo(new File([], name)), true, name);
  }
  for (const name of ['payload.svg', 'page.html', 'payload.png.exe', 'clip.mp4.exe', 'no-extension']) {
    const file = new File([], name);
    assert.equal(isImage(file), false, name);
    assert.equal(isVideo(file), false, name);
  }
});

test('does not parse PNG metadata from a non-PNG extension or double extension', async () => {
  const bytes = [SIGNATURE, textChunk('prompt', JSON.stringify({ '1': { class_type: 'KSampler' } }))];
  for (const name of ['spoof.jpg', 'spoof.png.exe']) {
    const file = new File(bytes, name, { type: 'image/png' });
    assert.deepEqual(await extractComfyMetadata(file), {});
  }
});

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

test('extracts valid compressed zTXt metadata', async () => {
  const prompt = { '2': { class_type: 'KSampler', inputs: { steps: 30 } } };
  const result = await extractComfyMetadata(png(ztxtChunk('prompt', JSON.stringify(prompt))));
  assert.deepEqual(result.prompt, prompt);
});

test('extracts valid compressed and uncompressed iTXt metadata', async () => {
  const workflow = { nodes: [{ id: 2, type: 'VAELoader' }] };
  const uncompressed = await extractComfyMetadata(png(itxtChunk('workflow', JSON.stringify(workflow))));
  const compressed = await extractComfyMetadata(png(itxtChunk('workflow', JSON.stringify(workflow), true)));
  assert.deepEqual(uncompressed.workflow, workflow);
  assert.deepEqual(compressed.workflow, workflow);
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

test('ignores malformed compressed metadata and unsupported compression methods', async () => {
  const invalidDeflate = chunk('zTXt', Buffer.concat([
    Buffer.from('prompt', 'latin1'), Buffer.from([0, 0]), Buffer.from('not-deflate')
  ]));
  const unsupportedMethod = ztxtChunk('prompt', '{"safe":true}', 1);
  const result = await extractComfyMetadata(png(invalidDeflate, unsupportedMethod));
  assert.deepEqual(result, {});
});

test('ignores malformed iTXt fields without throwing', async () => {
  const malformed = chunk('iTXt', Buffer.concat([
    Buffer.from('prompt', 'latin1'), Buffer.from([0, 1, 0, 0])
  ]));
  assert.deepEqual(await extractComfyMetadata(png(malformed)), {});
});

test('ignores metadata chunks larger than the 16 MiB per-chunk limit', async () => {
  const header = Buffer.alloc(8);
  header.writeUInt32BE(16 * 1024 * 1024 + 1, 0);
  header.write('tEXt', 4, 4, 'ascii');
  const file = new File([SIGNATURE, header], 'oversized-chunk.png');
  assert.deepEqual(await extractComfyMetadata(file), {});
});

test('stops reading metadata when cumulative metadata exceeds 16 MiB', async () => {
  const padding = Buffer.alloc(9 * 1024 * 1024, 0x20);
  const first = chunk('tEXt', Buffer.concat([Buffer.from('comment', 'latin1'), Buffer.from([0]), padding]));
  const second = chunk('tEXt', Buffer.concat([
    Buffer.from('comment', 'latin1'), Buffer.from([0]), Buffer.alloc(8 * 1024 * 1024, 0x20)
  ]));
  const laterWorkflow = textChunk('workflow', JSON.stringify({ nodes: [{ id: 3 }] }));
  const result = await extractComfyMetadata(png(first, second, laterWorkflow));
  assert.deepEqual(result, {});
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

test('does not inspect chunks after the PNG IEND marker', async () => {
  const file = new File([
    SIGNATURE,
    chunk('IEND', Buffer.alloc(0)),
    textChunk('workflow', JSON.stringify({ nodes: [{ id: 4 }] }))
  ], 'trailing-data.png');
  assert.deepEqual(await extractComfyMetadata(file), {});
});
