import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronDown, Search, X } from 'lucide-react';
import type { ChapterDefinition } from '../../lib/sceneTypes';
import { ThemeToggle } from './ThemeToggle';

interface ChapterNavProps {
  chapters: ChapterDefinition<Record<string, unknown>>[];
  activeChapterNumber: number;
  onSelectChapter: (chapterNumber: number) => void;
  onGoHome: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const PATH_GROUP_LABELS: {
  id: NonNullable<ChapterDefinition['pathGroup']>;
  label: string;
  note?: string;
}[] = [
  {
    id: 'foundations',
    label: 'Foundations',
    note: 'Core trust patterns',
  },
  {
    id: 'core',
    label: 'Human & Machine Core',
    note: 'Valid stopping point after Ch. 4',
  },
  {
    id: 'applied',
    label: 'Applied & Hardening',
    note: 'Production wire formats & replay defense',
  },
  {
    id: 'advanced',
    label: 'Agentic Scale',
    note: 'Advanced path for autonomous agents',
  },
];

export const ChapterNav: React.FC<ChapterNavProps> = ({
  chapters,
  activeChapterNumber,
  onSelectChapter,
  onGoHome,
  isDark,
  onToggleTheme,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const activeChapter =
    chapters.find((c) => c.number === activeChapterNumber) ?? chapters[0];

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.setTimeout(() => searchRef.current?.focus(), 30);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const filteredChapters = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return chapters;
    return chapters.filter((ch) => {
      const haystack = [
        String(ch.number),
        ch.learnerQuestion ?? ch.title,
        ch.technicalSubtitle ?? ch.shortTitle,
        ch.timelineLabel ?? '',
        ch.subtitle,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [chapters, query]);

  return (
    <header
      className="relative z-30 flex h-13 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3 sm:px-4"
      style={{ backgroundColor: 'var(--bg-panel)' }}
    >
      {/* Left: Brand (click to return to big-picture overview) */}
      <button
        type="button"
        onClick={onGoHome}
        title="Back to Trust Topology overview"
        className="flex shrink-0 items-center gap-2 rounded-lg py-0.5 pr-1 text-left transition-opacity hover:opacity-85"
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-400">
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            <circle cx="5" cy="6" r="2.5" />
            <circle cx="5" cy="18" r="2.5" />
            <circle cx="19" cy="12" r="3" />
            <path d="M7.5 7L16 11" />
            <path d="M7.5 17L16 13" />
          </svg>
        </div>
        <span className="hidden text-sm font-bold tracking-tight text-[var(--text-primary)] sm:inline">
          Trust Topology
        </span>
      </button>

      {/* Center: Named Chapters Menu Trigger */}
      <div ref={menuRef} className="relative min-w-0 flex-1 max-w-xl">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-haspopup="dialog"
          aria-label="Choose chapter"
          className="flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-left transition-colors hover:border-[var(--border-strong)]"
        >
          <div className="flex min-w-0 items-center gap-2">
            <BookOpen className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <span className="font-mono-tabular shrink-0 rounded bg-cyan-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-cyan-400">
              Ch. {activeChapter.number}/8
            </span>
            <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
              {activeChapter.learnerQuestion ?? activeChapter.title}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <span className="hidden md:inline">Chapters</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                menuOpen ? 'rotate-180' : ''
              }`}
            />
          </div>
        </button>

        {/* Searchable Chapters Menu Popover */}
        {menuOpen && (
          <div
            role="dialog"
            aria-label="Chapters directory"
            className="absolute top-full right-0 left-0 mt-1.5 max-h-[76vh] overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-panel)] shadow-2xl"
          >
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-3 py-2">
              <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump by question or topic (OAuth, PKCE, RFC 7523, GitHub, DPoP, WAG)…"
                className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="max-h-[62vh] overflow-y-auto p-2">
              {PATH_GROUP_LABELS.map((group) => {
                const items = filteredChapters.filter(
                  (c) => (c.pathGroup ?? 'foundations') === group.id
                );
                if (!items.length) return null;

                return (
                  <div key={group.id} className="mb-2.5 last:mb-0">
                    <div className="flex items-center justify-between px-2 py-1">
                      <span className="text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                        {group.label}
                      </span>
                      {group.note && (
                        <span className="text-[10px] text-[var(--text-muted)]">
                          {group.note}
                        </span>
                      )}
                    </div>
                    <div className="space-y-1">
                      {items.map((ch) => {
                        const isActive = ch.number === activeChapterNumber;
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            aria-current={isActive ? 'page' : undefined}
                            onClick={() => {
                              onSelectChapter(ch.number);
                              setMenuOpen(false);
                              setQuery('');
                            }}
                            className={`flex w-full items-start justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                              isActive
                                ? 'border-cyan-500/55 bg-cyan-500/12'
                                : 'border-transparent hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono-tabular text-[11px] font-bold text-cyan-400">
                                  {ch.number}.
                                </span>
                                <span className="text-xs font-semibold text-[var(--text-primary)]">
                                  {ch.learnerQuestion ?? ch.title}
                                </span>
                                {ch.v2Pilot && (
                                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-semibold text-emerald-400">
                                    v2 pilot
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                                <span>
                                  {ch.technicalSubtitle ?? ch.shortTitle}
                                </span>
                                {ch.timelineLabel && (
                                  <>
                                    <span className="text-[var(--text-muted)]">
                                      •
                                    </span>
                                    <span className="text-[var(--text-muted)]">
                                      {ch.timelineLabel}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {filteredChapters.length === 0 && (
                <div className="px-3 py-6 text-center text-xs text-[var(--text-muted)]">
                  No chapters match &ldquo;{query}&rdquo;.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right: Organizing Question Pill (desktop) + Theme Toggle */}
      <div className="flex shrink-0 items-center gap-2">
        <span className="hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] xl:inline-flex">
          Core question:{' '}
          <strong className="ml-1 font-semibold text-[var(--text-primary)]">
            Why would the receiver trust this request?
          </strong>
        </span>
        <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
      </div>
    </header>
  );
};
