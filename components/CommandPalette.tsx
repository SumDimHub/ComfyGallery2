import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface CommandAction {
  id: string;
  label: string;
  description: string;
  keywords?: string[];
  run: () => void;
}

interface CommandPaletteProps {
  actions: CommandAction[];
}

const isEditableTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
};

const CommandPalette: React.FC<CommandPaletteProps> = ({ actions }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredActions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return actions;
    return actions.filter(action =>
      [action.label, action.description, ...(action.keywords ?? [])]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [actions, query]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !event.altKey) {
        if (isEditableTarget(event.target)) return;
        event.preventDefault();
        setOpen(true);
        setQuery('');
        setActiveIndex(0);
      }
      if (event.key === 'Escape' && open) {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    setActiveIndex(index => Math.min(index, Math.max(0, filteredActions.length - 1)));
  }, [filteredActions.length]);

  const runActive = () => {
    const action = filteredActions[activeIndex];
    if (!action) return;
    setOpen(false);
    setQuery('');
    action.run();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 backdrop-blur-sm px-4 pt-[15vh]"
      onMouseDown={event => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/15 bg-[var(--bg-panel,#171717)] shadow-2xl"
      >
        <div className="border-b border-white/10 p-3">
          <input
            ref={inputRef}
            value={query}
            onChange={event => { setQuery(event.target.value); setActiveIndex(0); }}
            onKeyDown={event => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActiveIndex(index => Math.min(index + 1, filteredActions.length - 1));
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActiveIndex(index => Math.max(0, index - 1));
              } else if (event.key === 'Enter') {
                event.preventDefault();
                runActive();
              } else if (event.key === 'Escape') {
                event.preventDefault();
                setOpen(false);
              }
            }}
            placeholder="Search commands…"
            aria-label="Search commands"
            className="w-full rounded-xl bg-white/5 px-4 py-3 text-sm text-[var(--text-main)] outline-none placeholder:text-[var(--text-dim)] focus:ring-2 focus:ring-primary"
          />
        </div>
        <div className="max-h-[min(60vh,420px)] overflow-y-auto p-2" role="listbox" aria-label="Commands">
          {filteredActions.length ? filteredActions.map((action, index) => (
            <button
              key={action.id}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => { setOpen(false); setQuery(''); action.run(); }}
              className={index === activeIndex
                ? "flex w-full items-center justify-between gap-4 rounded-xl bg-primary/20 px-4 py-3 text-left text-[var(--text-main)]"
                : "flex w-full items-center justify-between gap-4 rounded-xl px-4 py-3 text-left text-[var(--text-dim)] transition hover:bg-white/5"}
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{action.label}</span>
                <span className="block truncate text-xs opacity-70">{action.description}</span>
              </span>
              <span className="shrink-0 text-[10px] uppercase tracking-wider opacity-50">Run</span>
            </button>
          )) : (
            <p className="px-4 py-8 text-center text-sm text-[var(--text-dim)]">No matching commands</p>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-white/10 px-4 py-2 text-[10px] text-[var(--text-dim)]">
          <span>↑ ↓ to navigate · Enter to run</span>
          <span>Esc to close</span>
        </div>
      </section>
    </div>
  );
};

export default CommandPalette;
