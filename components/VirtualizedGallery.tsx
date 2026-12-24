import React, { useCallback, useEffect } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { GalleryImage } from '../types';

type VirtualizedProps = {
  items: GalleryImage[];
  scrollRef: React.RefObject<HTMLDivElement | null>;
  renderItem: (item: GalleryImage, index: number) => React.ReactNode;
};

type GridProps = VirtualizedProps & {
  columns: number;
};

export const VirtualizedGalleryGrid = ({ items, scrollRef, renderItem, columns }: GridProps) => {
  const laneCount = Math.max(1, Math.min(12, Math.floor(columns) || 1));
  const getItemKey = useCallback((index: number) => items[index]?.id ?? index, [items]);

  const virtualizer = useVirtualizer<HTMLDivElement, HTMLDivElement>({
    count: items.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 320,
    getItemKey,
    lanes: laneCount,
    laneAssignmentMode: 'measured',
    gap: 16,
    overscan: Math.max(6, laneCount * 2),
    useFlushSync: false,
  });

  useEffect(() => {
    virtualizer.measure();
  }, [laneCount, virtualizer]);

  const columnWidth = 100 / laneCount;
  const columnGapOffset = (16 * (laneCount - 1)) / laneCount;

  return (
    <div
      className="relative mx-6 mt-6 mb-24 min-w-0"
      data-virtualized-grid
      style={{ height: virtualizer.getTotalSize() }}
    >
      {virtualizer.getVirtualItems().map((virtualItem) => {
        const item = items[virtualItem.index];
        if (!item) return null;

        return (
          <div
            key={virtualItem.key}
            ref={virtualizer.measureElement}
            data-index={virtualItem.index}
            className="absolute top-0"
            style={{
              left: `calc(${virtualItem.lane * columnWidth}% + ${virtualItem.lane * columnGapOffset}px)`,
              width: `calc(${columnWidth}% - ${columnGapOffset}px)`,
              transform: `translateY(${virtualItem.start}px)`,
            }}
          >
            {renderItem(item, virtualItem.index)}
          </div>
        );
      })}
    </div>
  );
};

export const VirtualizedExplorerList = ({ items, scrollRef, renderItem }: VirtualizedProps) => {
  const getItemKey = useCallback((index: number) => items[index]?.id ?? index, [items]);

  const virtualizer = useVirtualizer<HTMLDivElement, HTMLDivElement>({
    count: items.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 64,
    getItemKey,
    overscan: 12,
    useFlushSync: false,
  });

  return (
    <div
      className="relative w-full"
      data-virtualized-list
      style={{ height: virtualizer.getTotalSize() }}
    >
      {virtualizer.getVirtualItems().map((virtualItem) => {
        const item = items[virtualItem.index];
        if (!item) return null;

        return (
          <div
            key={virtualItem.key}
            ref={virtualizer.measureElement}
            data-index={virtualItem.index}
            className="absolute left-0 top-0 w-full"
            style={{ transform: `translateY(${virtualItem.start}px)` }}
          >
            {renderItem(item, virtualItem.index)}
          </div>
        );
      })}
    </div>
  );
};
