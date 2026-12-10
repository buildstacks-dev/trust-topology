import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Volume2 } from 'lucide-react';
import type { ChapterDefinition } from '../../lib/sceneTypes';
import { ThemeToggle } from './ThemeToggle';

interface LandingViewProps {
  chapters: ChapterDefinition<Record<string, unknown>>[];
  onStartFromBasics: () => void;
  onSelectChapter: (chapterNumber: number) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const ARC_GROUPS: {
  id: NonNullable<ChapterDefinition['pathGroup']>;
  title: string;
  caption: string;
  accent: string;
}[] = [
  {
    id: 'foundations',
    title: '1. Foundations',
    caption: 'From pairwise API keys to one trusted issuer',
    accent: 'text-cyan-400 border-cyan-500/35 bg-cyan-500/10',
  },
  {
    id: 'core',
    title: '2. Human & Machine Core',
    caption: 'Delegated user consent & asymmetric machine proof',
    accent: 'text-blue-400 border-blue-500/35 bg-blue-500/10',
  },
  {
    id: 'applied',
    title: '3. Production & Hardening',
    caption: 'Real-world downscoping & stolen-token defense',
    accent: 'text-amber-400 border-amber-500/35 bg-amber-500/10',
  },
  {
    id: 'advanced',
    title: '4. Agentic Scale',
    caption: 'Short-lived workload grants & zero-token brokers',
    accent: 'text-violet-400 border-violet-500/35 bg-violet-500/10',
  },
];

export const LandingView: React.FC<LandingViewProps> = ({
  chapters,
  onStartFromBasics,
  onSelectChapter,
  isDark,
  onToggleTheme,
}) => {
  const [audioPlaying, setAudioPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  const handleToggleOverviewAudio = () => {
    if (!audioRef.current) {
      audioRef.current = new Audio('/audio/intro.mp3');
      audioRef.current.onended = () => setAudioPlaying(false);
      audioRef.current.onerror = () => setAudioPlaying(false);
    }
    if (audioPlaying) {
      audioRef.current.pause();
      setAudioPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setAudioPlaying(true))
        .catch(() => setAudioPlaying(false));
    }
  };

  return (
    <div className="min-h-screen w-full bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Slim Top Header */}
      <header
        className="sticky top-0 z-20 flex h-13 items-center justify-between border-b border-[var(--border-subtle)] px-4 backdrop-blur-md sm:px-6"
        style={{ backgroundColor: 'color-mix(in srgb, var(--bg-panel) 90%, transparent)' }}
      >
        <div className="flex items-center gap-2">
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
          <span className="text-sm font-bold tracking-tight">Trust Topology</span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onStartFromBasics}
            className="hidden items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-cyan-500/50 sm:inline-flex"
          >
            <span>Open Chapter 1</span>
            <ArrowRight className="h-3.5 w-3.5 text-cyan-400" />
          </button>
          <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
        </div>
      </header>

      {/* Main Centered Content */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Hero Card: Big Picture + 4-Stage Visual Topology Strip */}
        <section
          className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] p-6 sm:p-8"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          {/* Subtle architectural dot grid backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                'radial-gradient(var(--grid-dot) 1.2px, transparent 1.2px)',
              backgroundSize: '24px 24px',
            }}
          />

          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
            {/* Left Copy & Primary CTAs */}
            <div className="space-y-4 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-cyan-300">
                <span>INTERACTIVE FIELD GUIDE</span>
                <span className="opacity-50">•</span>
                <span>8 CHAPTERS · NARRATED</span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl sm:leading-[1.12]">
                How do we safely authenticate millions of autonomous agents?
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
                Modern agentic security evolved from forty years of solving one
                engineering question:{' '}
                <strong className="font-semibold text-[var(--text-primary)]">
                  &ldquo;Why would the receiver trust this request?&rdquo;
                </strong>{' '}
                Walk from a single static API key to federated short-lived agent
                grants and zero-token credential brokers.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onStartFromBasics}
                  className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/60 bg-cyan-500/20 px-5 py-2.5 text-sm font-semibold text-cyan-100 shadow-sm transition-colors hover:bg-cyan-500/30"
                >
                  <span>Start from the basics (Chapter 1)</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={handleToggleOverviewAudio}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-panel)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-cyan-500/50"
                >
                  {audioPlaying ? (
                    <>
                      <Pause className="h-4 w-4 text-cyan-400" />
                      <span>Pause overview</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-4 w-4 text-cyan-400" />
                      <span>Listen to overview</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right: 4-Stage Visual Topology Progression SVG */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)]/90 p-4 backdrop-blur-sm lg:col-span-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                <span>The 40-Year Topology Shift</span>
                <span className="font-mono-tabular text-cyan-400">
                  N × M → N + M → Agents
                </span>
              </div>

              <svg
                viewBox="0 0 420 220"
                className="h-auto w-full"
                role="img"
                aria-label="Four-stage visual evolution from pairwise API key mesh to central issuer, proof of possession, and agentic credential broker"
              >
                {/* Stage 1: Pairwise Mesh */}
                <g transform="translate(8, 12)">
                  <rect
                    x="0"
                    y="0"
                    width="192"
                    height="88"
                    rx="10"
                    fill="var(--bg-elevated)"
                    stroke="var(--border-subtle)"
                  />
                  <text
                    x="12"
                    y="19"
                    fill="var(--text-secondary)"
                    fontSize="9.5"
                    fontWeight="600"
                    className="font-mono-tabular"
                  >
                    1. PAIRWISE KEYS (N × M)
                  </text>
                  <g stroke="var(--text-muted)" strokeOpacity="0.45" strokeWidth="1.2">
                    <line x1="36" y1="38" x2="156" y2="38" />
                    <line x1="36" y1="38" x2="156" y2="56" />
                    <line x1="36" y1="38" x2="156" y2="74" />
                    <line x1="36" y1="56" x2="156" y2="38" />
                    <line x1="36" y1="56" x2="156" y2="56" />
                    <line x1="36" y1="56" x2="156" y2="74" />
                    <line x1="36" y1="74" x2="156" y2="38" />
                    <line x1="36" y1="74" x2="156" y2="56" />
                    <line x1="36" y1="74" x2="156" y2="74" />
                  </g>
                  {[38, 56, 74].map((cy) => (
                    <React.Fragment key={cy}>
                      <circle cx="32" cy={cy} r="4.5" fill="var(--role-client)" />
                      <circle cx="160" cy={cy} r="4.5" fill="var(--role-resource)" />
                    </React.Fragment>
                  ))}
                </g>

                {/* Stage 2: Central Issuer */}
                <g transform="translate(220, 12)">
                  <rect
                    x="0"
                    y="0"
                    width="192"
                    height="88"
                    rx="10"
                    fill="var(--bg-elevated)"
                    stroke="var(--border-subtle)"
                  />
                  <text
                    x="12"
                    y="19"
                    fill="var(--text-secondary)"
                    fontSize="9.5"
                    fontWeight="600"
                    className="font-mono-tabular"
                  >
                    2. CENTRAL ISSUER (N + M)
                  </text>
                  <g stroke="var(--role-authority)" strokeOpacity="0.65" strokeWidth="1.3">
                    <line x1="34" y1="38" x2="96" y2="56" />
                    <line x1="34" y1="56" x2="96" y2="56" />
                    <line x1="34" y1="74" x2="96" y2="56" />
                  </g>
                  <g
                    stroke="var(--role-resource)"
                    strokeOpacity="0.65"
                    strokeDasharray="3 3"
                    strokeWidth="1.3"
                  >
                    <line x1="96" y1="56" x2="158" y2="38" />
                    <line x1="96" y1="56" x2="158" y2="56" />
                    <line x1="96" y1="56" x2="158" y2="74" />
                  </g>
                  {[38, 56, 74].map((cy) => (
                    <React.Fragment key={cy}>
                      <circle cx="32" cy={cy} r="4.5" fill="var(--role-client)" />
                      <circle cx="160" cy={cy} r="4.5" fill="var(--role-resource)" />
                    </React.Fragment>
                  ))}
                  <circle cx="96" cy="56" r="9" fill="var(--role-authority)" />
                </g>

                {/* Stage 3: Key-Bound & Delegated */}
                <g transform="translate(8, 118)">
                  <rect
                    x="0"
                    y="0"
                    width="192"
                    height="88"
                    rx="10"
                    fill="var(--bg-elevated)"
                    stroke="var(--border-subtle)"
                  />
                  <text
                    x="12"
                    y="19"
                    fill="var(--text-secondary)"
                    fontSize="9.5"
                    fontWeight="600"
                    className="font-mono-tabular"
                  >
                    3. KEY-BOUND &amp; SCOPED
                  </text>
                  <line
                    x1="36"
                    y1="56"
                    x2="154"
                    y2="56"
                    stroke="var(--role-client)"
                    strokeWidth="2"
                  />
                  <rect
                    x="58"
                    y="45"
                    width="76"
                    height="22"
                    rx="11"
                    fill="var(--bg-panel)"
                    stroke="var(--role-broker)"
                    strokeWidth="1.4"
                  />
                  <text
                    x="96"
                    y="59"
                    textAnchor="middle"
                    fill="var(--text-primary)"
                    fontSize="8.8"
                    fontWeight="600"
                    className="font-mono-tabular"
                  >
                    DPoP + aud
                  </text>
                  <circle cx="32" cy="56" r="6" fill="var(--role-human)" />
                  <circle cx="160" cy="56" r="6" fill="var(--role-resource)" />
                </g>

                {/* Stage 4: Millions of Agents + Broker */}
                <g transform="translate(220, 118)">
                  <rect
                    x="0"
                    y="0"
                    width="192"
                    height="88"
                    rx="10"
                    fill="var(--bg-elevated)"
                    stroke="var(--role-broker)"
                    strokeOpacity="0.55"
                  />
                  <text
                    x="12"
                    y="19"
                    fill="var(--role-broker)"
                    fontSize="9.5"
                    fontWeight="700"
                    className="font-mono-tabular"
                  >
                    4. AGENTIC BROKER (10⁶)
                  </text>
                  <g stroke="var(--role-agent)" strokeOpacity="0.6" strokeWidth="1.3">
                    <line x1="34" y1="38" x2="96" y2="56" />
                    <line x1="34" y1="56" x2="96" y2="56" />
                    <line x1="34" y1="74" x2="96" y2="56" />
                  </g>
                  <line
                    x1="106"
                    y1="56"
                    x2="154"
                    y2="46"
                    stroke="var(--role-resource)"
                    strokeWidth="2"
                  />
                  <line
                    x1="106"
                    y1="56"
                    x2="154"
                    y2="70"
                    stroke="var(--role-attacker)"
                    strokeDasharray="3 3"
                    strokeWidth="1.4"
                  />
                  {[38, 56, 74].map((cy) => (
                    <circle key={cy} cx="32" cy={cy} r="4.2" fill="var(--role-agent)" />
                  ))}
                  <polygon
                    points="96,46 105,51 105,61 96,66 87,61 87,51"
                    fill="var(--role-broker)"
                  />
                  <circle cx="160" cy="46" r="5" fill="var(--role-resource)" />
                  <circle cx="160" cy="70" r="5" fill="var(--role-attacker)" />
                </g>
              </svg>
            </div>
          </div>
        </section>

        {/* Full 8-Chapter Curriculum Map (Start Fresh or Jump Straight In) */}
        <section className="mt-8 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-bold tracking-tight text-[var(--text-primary)]">
                Explore the 8-chapter path
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Start at Chapter 1, or jump directly to any question below.
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {ARC_GROUPS.map((group) => {
              const items = chapters.filter(
                (c) => (c.pathGroup ?? 'foundations') === group.id
              );
              return (
                <div
                  key={group.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div>
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${group.accent}`}
                      >
                        {group.title}
                      </span>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        {group.caption}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {items.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => onSelectChapter(ch.number)}
                        className="group flex w-full items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-left transition-all hover:border-cyan-500/50 hover:bg-[var(--bg-hover)]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono-tabular text-xs font-bold text-cyan-400">
                              {ch.number}.
                            </span>
                            <span className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-cyan-300">
                              {ch.learnerQuestion ?? ch.title}
                            </span>
                          </div>
                          <div className="mt-1 space-y-0.5 pl-5 text-[11.5px]">
                            <div className="text-[var(--text-secondary)]">
                              {ch.technicalSubtitle ?? ch.shortTitle}
                            </div>
                            {ch.timelineLabel && (
                              <div className="text-[10.5px] text-[var(--text-muted)]">
                                {ch.timelineLabel}
                              </div>
                            )}
                          </div>
                        </div>
                        <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-400" />
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
