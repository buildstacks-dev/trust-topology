import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pause,
  Play,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type {
  ChapterDefinition,
  ExperimentControlSpec,
} from '../../lib/sceneTypes';

interface NarrativePanelProps {
  chapter: ChapterDefinition<Record<string, unknown>>;
  stepIndex: number;
  onStepChange: (nextStep: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  playbackSpeed: number;
  onChangeSpeed: (speed: number) => void;
  experimentState: Record<string, unknown>;
  onControlChange: (controlId: string, value: unknown) => void;
  hasNextChapter: boolean;
  onNextChapter: () => void;
  mode: 'guided' | 'sandbox';
}

const SPEEDS = [0.5, 1, 2];

export const NarrativePanel: React.FC<NarrativePanelProps> = ({
  chapter,
  stepIndex,
  onStepChange,
  isPlaying,
  onTogglePlay,
  playbackSpeed,
  onChangeSpeed,
  experimentState,
  onControlChange,
  hasNextChapter,
  onNextChapter,
  mode,
}) => {
  const [noteOpen, setNoteOpen] = useState(false);
  const currentStep = chapter.steps[stepIndex] ?? chapter.steps[0];
  const isLastStep = stepIndex >= chapter.steps.length - 1;

  const renderControl = (ctrl: ExperimentControlSpec) => {
    const rawVal = experimentState[ctrl.id];

    if (ctrl.type === 'slider') {
      const numVal = typeof rawVal === 'number' ? rawVal : ctrl.min ?? 1;
      return (
        <div key={ctrl.id} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor={`slider-${ctrl.id}`}
              className="font-medium text-[var(--text-secondary)]"
            >
              {ctrl.label}
            </label>
            <span className="font-mono-tabular rounded bg-[var(--bg-app)] px-1.5 py-0.5 text-xs font-semibold text-[var(--text-primary)]">
              {numVal}
            </span>
          </div>
          <input
            id={`slider-${ctrl.id}`}
            type="range"
            min={ctrl.min ?? 1}
            max={ctrl.max ?? 20}
            step={ctrl.step ?? 1}
            value={numVal}
            onChange={(e) => onControlChange(ctrl.id, Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer rounded-lg"
          />
        </div>
      );
    }

    if (ctrl.type === 'segmented' && ctrl.options) {
      const strVal = String(rawVal ?? ctrl.options[0]?.value ?? '');
      const colClass =
        ctrl.options.length === 3 ? 'grid-cols-3' : 'grid-cols-2';
      return (
        <div key={ctrl.id} className="space-y-1">
          <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
            {ctrl.label}
          </span>
          <div
            className={`grid ${colClass} gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-1`}
          >
            {ctrl.options.map((opt) => {
              const active = opt.value === strVal;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onControlChange(ctrl.id, opt.value)}
                  className={`truncate rounded-md px-2 py-1.5 text-[11px] font-semibold transition-all ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/50'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (ctrl.type === 'checkbox-group' && ctrl.options) {
      const selected = Array.isArray(rawVal) ? (rawVal as string[]) : [];
      return (
        <div key={ctrl.id} className="space-y-1">
          <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
            {ctrl.label}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {ctrl.options.map((opt) => {
              const checked = selected.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    const next = checked
                      ? selected.filter((v) => v !== opt.value)
                      : [...selected, opt.value];
                    onControlChange(ctrl.id, next);
                  }}
                  className={`font-mono-tabular flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10.5px] font-medium transition-colors ${
                    checked
                      ? 'border-emerald-500/55 bg-emerald-500/15 text-emerald-300'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  <span
                    className={`inline-block h-2 w-2 rounded-xs ${
                      checked ? 'bg-emerald-400' : 'bg-[var(--border-strong)]'
                    }`}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (ctrl.type === 'toggle' || ctrl.type === 'button') {
      const active = Boolean(rawVal);
      const isDanger = ctrl.variant === 'danger';
      const isAccent = ctrl.variant === 'accent';

      let btnClass =
        'border-[var(--border-strong)] bg-[var(--bg-app)] text-[var(--text-primary)] hover:border-cyan-500/50';
      if (active && isDanger) {
        btnClass =
          'border-rose-500/70 bg-rose-500/20 text-rose-300 shadow-xs';
      } else if (!active && isDanger) {
        btnClass =
          'border-rose-500/35 bg-rose-500/8 text-rose-300 hover:bg-rose-500/15';
      } else if (active && isAccent) {
        btnClass =
          'border-amber-500/70 bg-amber-500/20 text-amber-300 shadow-xs';
      } else if (!active && isAccent) {
        btnClass =
          'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/18';
      } else if (active) {
        btnClass = 'border-cyan-500/60 bg-cyan-500/18 text-cyan-300';
      }

      return (
        <button
          key={ctrl.id}
          type="button"
          onClick={() => onControlChange(ctrl.id, !active)}
          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold transition-all ${btnClass}`}
        >
          <span className="flex items-center gap-2">
            {isDanger ? (
              <ShieldAlert className="h-3.5 w-3.5" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>{active && ctrl.activeLabel ? ctrl.activeLabel : ctrl.label}</span>
          </span>
          <span className="font-mono-tabular rounded border border-current/25 px-1.5 py-0.5 text-[10px] uppercase">
            {active ? 'ACTIVE' : 'TRIGGER'}
          </span>
        </button>
      );
    }

    return null;
  };

  return (
    <section className="flex flex-col gap-2.5 border-b border-[var(--border-subtle)] p-3.5">
      {/* Chapter Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-cyan-400 uppercase">
            <span>Chapter {chapter.number}</span>
            <span className="text-[var(--text-muted)]">•</span>
            <span className="text-[var(--text-secondary)]">
              {mode === 'sandbox' ? 'Free Sandbox Unlocked' : `Step ${stepIndex + 1} of ${chapter.steps.length}`}
            </span>
          </div>
          <h1 className="mt-0.5 text-base font-bold tracking-tight text-[var(--text-primary)]">
            {chapter.title}
          </h1>
        </div>
      </div>

      {/* Step Card (Concise <50-word Micro-copy) */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-[var(--text-primary)]">
            {currentStep.title}
          </h2>
          {/* Step dots */}
          <div className="flex items-center gap-1">
            {chapter.steps.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onStepChange(idx)}
                aria-label={`Go to step ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIndex
                    ? 'w-5 bg-cyan-400'
                    : 'w-1.5 bg-[var(--border-strong)] hover:bg-[var(--text-muted)]'
                }`}
              />
            ))}
          </div>
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          {currentStep.explanation}
        </p>

        {currentStep.architectNote && (
          <div className="mt-2 border-t border-[var(--border-subtle)] pt-1.5">
            <button
              type="button"
              onClick={() => setNoteOpen((v) => !v)}
              className="flex w-full items-center justify-between text-[11px] font-medium text-amber-400/90 hover:text-amber-300"
            >
              <span>Architect&apos;s Note</span>
              {noteOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
            {noteOpen && (
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                {currentStep.architectNote}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Step Playback Bar (Prev, Play/Pause, Next, Speed 0.5x/1x/2x) */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onStepChange(Math.max(0, stepIndex - 1))}
            disabled={stepIndex === 0}
            className="flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Prev</span>
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-cyan-500/45 bg-cyan-500/15 px-3 text-xs font-semibold text-cyan-300 transition-colors hover:bg-cyan-500/25"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Play</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              onStepChange(Math.min(chapter.steps.length - 1, stepIndex + 1))
            }
            disabled={isLastStep}
            className="flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Speed Selector */}
        <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
          {SPEEDS.map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => onChangeSpeed(spd)}
              className={`font-mono-tabular rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                playbackSpeed === spd
                  ? 'bg-[var(--bg-app)] text-cyan-400'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {spd}x
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Experiment Controls */}
      {chapter.controls.length > 0 && (
        <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Interactive Proof &amp; Stress-Test
            </span>
          </div>
          <div className="space-y-2.5">
            {chapter.controls.map((ctrl) => renderControl(ctrl))}
          </div>
        </div>
      )}

      {/* Next Chapter CTA on final step */}
      {isLastStep && hasNextChapter && (
        <button
          type="button"
          onClick={onNextChapter}
          className="flex items-center justify-between rounded-xl border border-amber-500/45 bg-amber-500/12 px-3.5 py-2 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/20"
        >
          <span>Continue to Chapter {chapter.number + 1}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      )}
    </section>
  );
};
