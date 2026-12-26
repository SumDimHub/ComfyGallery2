import test from 'node:test';
import assert from 'node:assert/strict';
import { MemoryThumbnailPipeline } from '../utils/thumbnailPipeline.ts';

const makePipeline = (options = {}) => {
  const revoked = [];
  let next = 0;
  const pipeline = new MemoryThumbnailPipeline({
    maxBytes: 10,
    maxEntries: 2,
    createObjectURL: () => `blob:test-${++next}`,
    revokeObjectURL: (url) => revoked.push(url),
    ...options,
  });
  return { pipeline, revoked };
};

test('reuses an in-memory URL for the same key and Blob while leased', () => {
  const { pipeline } = makePipeline();
  const blob = new Blob(['1234']);
  const first = pipeline.acquire('media-1', blob);
  const second = pipeline.acquire('media-1', blob);
  assert.equal(first.url, second.url);
  assert.deepEqual(pipeline.stats, { entries: 1, bytes: 4, activeLeases: 2 });
  first.release();
  second.release();
  assert.equal(pipeline.stats.entries, 1);
});

test('evicts the least-recently-used idle entry to stay within the byte budget', () => {
  const { pipeline, revoked } = makePipeline();
  const a = pipeline.acquire('a', new Blob(['1234']));
  a.release();
  const b = pipeline.acquire('b', new Blob(['5678']));
  b.release();
  const c = pipeline.acquire('c', new Blob(['abcd']));
  assert.deepEqual(revoked, ['blob:test-1']);
  assert.equal(pipeline.stats.bytes, 8);
  c.release();
});

test('never evicts an active lease and trims it after release', () => {
  const { pipeline, revoked } = makePipeline({ maxBytes: 5 });
  const pinned = pipeline.acquire('pinned', new Blob(['1234']));
  const second = pipeline.acquire('second', new Blob(['5678']));
  assert.equal(revoked.length, 0);
  second.release();
  assert.deepEqual(revoked, ['blob:test-2']);
  pinned.release();
  assert.equal(pipeline.stats.bytes, 4);
});

test('oversized blobs bypass the cache and revoke exactly once', () => {
  const { pipeline, revoked } = makePipeline({ maxBytes: 3 });
  const lease = pipeline.acquire('large', new Blob(['larger']));
  assert.equal(pipeline.stats.entries, 0);
  lease.release();
  lease.release();
  assert.deepEqual(revoked, ['blob:test-1']);
});

test('same key with a different Blob never aliases the previous media URL', () => {
  const { pipeline } = makePipeline();
  const first = pipeline.acquire('same-id', new Blob(['one']));
  const second = pipeline.acquire('same-id', new Blob(['two']));
  assert.notEqual(first.url, second.url);
  first.release();
  second.release();
});
