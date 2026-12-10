import React, { useState } from 'react';
import { Check, Compass, Link2, Sliders } from 'lucide-react';
import type { ChapterDefinition, TrackId } from '../../lib/sceneTypes';
import { ThemeToggle } from './ThemeToggle';

interface ChapterNavProps {
  chapters: ChapterDefinition<Record<string, unknown>>[];
  activeChapterNumber: number;
  onSelectChapter: (chapterNumber: number) => void;
  mode: 'guided' | 'sandbox';
  onChangeMode: (mode: 'guided' | 'sandbox') => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const TRACK_BADGE_STYLES: Record<TrackId, string> = {
  foundations: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-400',
  'human-identity': 'border-blue-500/40 bg-blue-500/10 text-blue-400',
  'machine-identity': 'border-amber-500/40 bg-amber-500/10 text-amber-400',
  'security-hardening': 'border-rose-500/40 bg-rose-500/10 text-rose-400',
  'agentic-scale': 'border-violet-500/40 bg-violet-500/10 text-violet-400',
};

export const ChapterNav: React.FC<ChapterNavProps> = ({
  chapters,
  activeChapterNumber,
  onSelectChapter,
  mode,
  onChangeMode,
  isDark,
  onToggleTheme,
}) => {
  const [copied, setCopied] = useState(false);
  const activeChapter =
    chapters.find((c) => c.number === activeChapterNumber) ?? chapters[0];

  const handleCopyDeepLink = () => {
    if (typeof window === 'undefined') return;
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <header
      className="flex min-h-13 flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-2"
      style={{ backgroundColor: 'var(--bg-panel)' }}
    >
      {/* Left: Brand + Active Track Badge */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-400">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="5" cy="6" r="2.5" />
              <circle cx="5" cy="18" r="2.5" />
              <circle cx="19" cy="12" r="3" />
              <path d="M7.5 7L16 11" />
              <path d="M7.5 17L16 13" />
            </svg>
          </div>
          <span className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
            Trust Topology
          </span>
        </div>

        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${
            TRACK_BADGE_STYLES[activeChapter.track]
          }`}
        >
          {activeChapter.trackLabel}
        </span>
      </div>

      {/* Center: 1..8 Chapter Progress Stepper */}
      <nav
        aria-label="Chapters"
        className="flex items-center gap-1 overflow-x-auto py-0.5"
      >
        {chapters.map((ch) => {
          const isActive = ch.number === activeChapterNumber;
          const isUnlocked = ch.implemented;

          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                if (isUnlocked) {
                  onSelectChapter(ch.number);
                }
              }}
              disabled={!isUnlocked}
              title={
                isUnlocked
                  ? `Chapter ${ch.number}: ${ch.title}`
                  : `Chapter ${ch.number}: ${ch.title} (Upcoming in Phase 2–3)`
              }
              className={`group flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                isActive
                  ? 'border-cyan-500/60 bg-cyan-500/15 text-[var(--text-primary)] shadow-xs'
                  : isUnlocked
                    ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    : 'cursor-not-allowed border-transparent bg-transparent text-[var(--text-muted)] opacity-50'
              }`}
            >
              <span
                className={`font-mono-tabular text-[11px] font-semibold ${
                  isActive ? 'text-cyan-400' : ''
                }`}
              >
                {ch.number}
              </span>
              <span className="hidden 2xl:inline">{ch.shortTitle}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Guided Story vs Free Sandbox + Theme Toggle */}
      <div className="flex items-center gap-2">
        <div className="flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => onChangeMode('guided')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
              mode === 'guided'
                ? 'bg-cyan-500/18 text-cyan-400'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Guided Story</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('sandbox')}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
              mode === 'sandbox'
                ? 'bg-amber-500/18 text-amber-400'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>Free Sandbox</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleCopyDeepLink}
          title="Copy shareable link to this chapter & step"
          className="flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Link2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Share</span>
            </>
          )}
        </button>

        <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
      </div>
    </header>
  );
};
