export type ThumbnailLease = { url: string; release: () => void };

type Entry = {
  key: string;
  blob: Blob;
  url: string;
  bytes: number;
  references: number;
  lastUsed: number;
};

export type ThumbnailPipelineOptions = {
  maxBytes?: number;
  maxEntries?: number;
  createObjectURL?: (blob: Blob) => string;
  revokeObjectURL?: (url: string) => void;
};

/**
 * A bounded, in-memory object-URL cache. It never writes preview data to disk.
 * Active leases are pinned; idle entries are evicted in deterministic LRU order.
 */
export class MemoryThumbnailPipeline {
  private readonly entries = new Map<string, Entry>();
  private readonly maxBytes: number;
  private readonly maxEntries: number;
  private readonly createUrl: (blob: Blob) => string;
  private readonly revokeUrl: (url: string) => void;
  private clock = 0;
  private bytes = 0;

  constructor(options: ThumbnailPipelineOptions = {}) {
    this.maxBytes = Math.max(0, options.maxBytes ?? 64 * 1024 * 1024);
    this.maxEntries = Math.max(0, Math.floor(options.maxEntries ?? 256));
    this.createUrl = options.createObjectURL ?? ((blob) => URL.createObjectURL(blob));
    this.revokeUrl = options.revokeObjectURL ?? ((url) => URL.revokeObjectURL(url));
  }

  acquire(key: string, blob: Blob): ThumbnailLease {
    const existing = this.entries.get(key);
    if (existing && existing.blob === blob) {
      existing.references += 1;
      existing.lastUsed = ++this.clock;
      return this.createLease(existing);
    }
    // Do not replace an entry that is still leased: existing consumers must
    // retain a valid URL until their own release. The new source stays ephemeral.
    if (existing && existing.references > 0) {
      return this.createDisposableLease(this.createUrl(blob));
    }
    if (existing) {
      this.entries.delete(key);
      this.bytes -= existing.bytes;
      this.revokeUrl(existing.url);
    }

    const url = this.createUrl(blob);
    const size = Math.max(0, blob.size);
    // Oversized items and zero-capacity configurations get a disposable URL,
    // not an entry that can silently exceed the configured memory budget.
    if (size > this.maxBytes || this.maxEntries === 0 || this.maxBytes === 0) {
      return this.createDisposableLease(url);
    }

    const entry: Entry = {
      key,
      blob,
      url,
      bytes: size,
      references: 1,
      lastUsed: ++this.clock,
    };
    this.entries.set(key, entry);
    this.bytes += size;
    this.trim();
    return this.createLease(entry);
  }

  get stats() {
    return { entries: this.entries.size, bytes: this.bytes, activeLeases: [...this.entries.values()].reduce((sum, entry) => sum + entry.references, 0) };
  }

  private createLease(entry: Entry): ThumbnailLease {
    let released = false;
    return {
      url: entry.url,
      release: () => {
        if (released) return;
        released = true;
        entry.references = Math.max(0, entry.references - 1);
        entry.lastUsed = ++this.clock;
        this.trim();
      },
    };
  }

  private createDisposableLease(url: string): ThumbnailLease {
    let released = false;
    return {
      url,
      release: () => {
        if (released) return;
        released = true;
        this.revokeUrl(url);
      },
    };
  }

  private trim() {
    while (this.entries.size > this.maxEntries || this.bytes > this.maxBytes) {
      let oldest: Entry | undefined;
      for (const entry of this.entries.values()) {
        if (entry.references === 0 && (!oldest || entry.lastUsed < oldest.lastUsed)) oldest = entry;
      }
      if (!oldest) break;
      this.entries.delete(oldest.key);
      this.bytes -= oldest.bytes;
      this.revokeUrl(oldest.url);
    }
  }
}

export const thumbnailPipeline = new MemoryThumbnailPipeline();
