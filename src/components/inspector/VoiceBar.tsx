import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  FileText,
  Link2,
  MoreHorizontal,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { NarrationCue } from '../../lib/sceneTypes';
import type { NarrationState } from '../../lib/narration';

interface VoiceBarProps {
  cues: NarrationCue[];
  narration: NarrationState;
  onPlay: (fromIndex?: number) => void;
  onPause: () => void;
  onResume: () => void;
  onReplay: () => void;
  onChangeRate: (rate: number) => void;
  onToggleSound: () => void;
  onTurnOffListening: () => void;
  timelineLabel?: string;
  timelineSourceUrl?: string;
  timelineSourceLabel?: string;
}

const RATES = [0.85, 1, 1.25];

export const VoiceBar: React.FC<VoiceBarProps> = ({
  cues,
  narration,
  onPlay,
  onPause,
  onResume,
  onReplay,
  onChangeRate,
  onToggleSound,
  onTurnOffListening,
  timelineLabel,
  timelineSourceUrl,
  timelineSourceLabel,
}) => {
  // Opt-in transcript: NEVER forced open by pressing Listen, always closable during playback!
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'fallback'>(
    'idle'
  );
  const [fallbackUrl, setFallbackUrl] = useState('');

  const handleCopyStepLink = async () => {
    if (typeof window === 'undefined') return;
    const url = window.location.href;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(url);
      setCopyStatus('copied');
      window.setTimeout(() => setCopyStatus('idle'), 2200);
    } catch {
      setFallbackUrl(url);
      setCopyStatus('fallback');
    }
  };

  return (
    <div className="space-y-2">
      {/* Compact Single-Row Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5">
          {cues.length > 0 && (
            <>
              {narration.isPlaying ? (
                <button
                  type="button"
                  onClick={onPause}
                  className="flex items-center gap-1.5 rounded-lg border border-cyan-500/55 bg-cyan-500/18 px-2.5 py-1 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/26"
                >
                  <Pause className="h-3.5 w-3.5" />
                  <span>Pause</span>
                </button>
              ) : narration.isPaused ? (
                <button
                  type="button"
                  onClick={onResume}
                  className="flex items-center gap-1.5 rounded-lg border border-cyan-500/50 bg-cyan-500/15 px-2.5 py-1 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/24"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Resume</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onPlay(0)}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-cyan-500/50 hover:text-cyan-300"
                >
                  <Volume2 className="h-3.5 w-3.5 text-cyan-400" />
                  <span>
                    {narration.listeningEnabled ? 'Play audio' : 'Listen'}
                  </span>
                </button>
              )}

              {(narration.isPlaying ||
                narration.isPaused ||
                narration.listeningEnabled) && (
                <button
                  type="button"
                  onClick={onReplay}
                  title="Replay this step's narration"
                  aria-label="Replay narration"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              )}

              {narration.listeningEnabled && (
                <button
                  type="button"
                  onClick={onTurnOffListening}
                  title="Stop continuous chapter audio"
                  className="rounded-md px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Auto-audio on · Off
                </button>
              )}
            </>
          )}
        </div>

        {/* Right: Opt-in Transcript + Overflow (Speed, Sound, Source, Copy Link) */}
        <div className="flex items-center gap-1">
          {cues.length > 0 && (
            <button
              type="button"
              onClick={() => setTranscriptOpen((v) => !v)}
              aria-expanded={transcriptOpen}
              className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                transcriptOpen
                  ? 'border-cyan-500/45 bg-cyan-500/12 text-cyan-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <FileText className="h-3 w-3" />
              <span>Transcript</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setDetailsOpen((v) => !v)}
            aria-expanded={detailsOpen}
            aria-label="Audio speed, chapter history, and copy step link"
            title="Audio options, timeline & copy step link"
            className={`flex h-7 w-7 items-center justify-center rounded-md border transition-colors ${
              detailsOpen
                ? 'border-cyan-500/45 bg-cyan-500/12 text-cyan-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Opt-in Closable Transcript */}
      {transcriptOpen && cues.length > 0 && (
        <div
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5"
          aria-live="polite"
        >
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Narration Transcript
            </span>
            <button
              type="button"
              onClick={() => setTranscriptOpen(false)}
              aria-label="Close transcript"
              className="flex items-center gap-0.5 text-[10.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3 w-3" />
              <span>Close</span>
            </button>
          </div>
          <div className="space-y-1">
            {cues.map((cue, idx) => {
              const isCurrent =
                (narration.isPlaying || narration.isPaused) &&
                narration.currentCueIndex === idx;
              return (
                <button
                  key={cue.id}
                  type="button"
                  onClick={() => onPlay(idx)}
                  className={`block w-full rounded-md px-2 py-1 text-left text-[11.5px] leading-snug transition-colors ${
                    isCurrent
                      ? 'border-l-2 border-cyan-400 bg-cyan-500/12 font-medium text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-panel)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {cue.text}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Secondary Utility Tray (Speed, Sound/Text-only, Timeline History, Copy Step Link) */}
      {detailsOpen && (
        <div className="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleSound}
                aria-pressed={!narration.soundOn}
                className="flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2 py-1 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {narration.soundOn ? (
                  <>
                    <Volume2 className="h-3 w-3 text-cyan-400" />
                    <span>Audio on</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3 w-3 text-amber-400" />
                    <span>Text only</span>
                  </>
                )}
              </button>

              <div className="flex items-center rounded border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-0.5">
                {RATES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={narration.rate === r}
                    onClick={() => onChangeRate(r)}
                    className={`font-mono-tabular rounded px-1.5 py-0.5 text-[10px] font-medium ${
                      narration.rate === r
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {r}x
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyStepLink}
              className="flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2 py-1 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {copyStatus === 'copied' ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  <span className="text-emerald-400">Link copied</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3 w-3" />
                  <span>Copy link to this step</span>
                </>
              )}
            </button>
          </div>

          {copyStatus === 'fallback' && (
            <div className="rounded border border-amber-500/40 bg-amber-500/10 p-1.5">
              <div className="text-[10px] text-amber-300">
                Select and copy this step link:
              </div>
              <input
                type="text"
                readOnly
                value={fallbackUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="font-mono-tabular mt-1 w-full rounded border border-[var(--border-strong)] bg-[var(--bg-app)] px-2 py-0.5 text-[10.5px] text-[var(--text-primary)]"
              />
            </div>
          )}

          {timelineLabel && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-1.5 text-[var(--text-muted)]">
              <span>{timelineLabel}</span>
              {timelineSourceUrl && (
                <a
                  href={timelineSourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 text-cyan-400 hover:underline"
                >
                  <span>{timelineSourceLabel ?? 'Primary source'}</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
