import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FileSearch,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type {
  ChapterDefinition,
  ExperimentControlSpec,
  FocusedMiniSceneSpec,
  InspectorTargetData,
  VerdictTone,
} from '../../lib/sceneTypes';
import type { NarrationState } from '../../lib/narration';
import { VoiceBar } from './VoiceBar';
import { FocusedMiniScene } from '../canvas/FocusedMiniScene';

interface NarrativePanelProps {
  chapter: ChapterDefinition<Record<string, unknown>>;
  stepIndex: number;
  onStepChange: (nextStep: number) => void;
  isPlayingMotion: boolean;
  onToggleMotion: () => void;
  experimentState: Record<string, unknown>;
  onControlChange: (controlId: string, value: unknown) => void;
  onResetExample: () => void;
  onReturnToStory: () => void;
  isDivergedFromStory: boolean;
  tryItOutcome?: string;
  hasNextChapter: boolean;
  onNextChapter: () => void;
  predictionSelection: string | null;
  onSelectPrediction: (optionId: string) => void;
  narration: NarrationState;
  activeCues: NonNullable<ChapterDefinition['steps'][number]['cues']>;
  onPlayNarration: (fromIndex?: number) => void;
  onPauseNarration: () => void;
  onResumeNarration: () => void;
  onReplayNarration: () => void;
  onChangeNarrationRate: (rate: number) => void;
  onToggleNarrationSound: () => void;
  onTurnOffListening: () => void;
  defaultInspector: InspectorTargetData;
  onOpenInspector: (tab?: 'verdict' | 'http' | 'credential') => void;
  focusedMiniScene?: FocusedMiniSceneSpec;
  mobileCanvasExpanded: boolean;
  onToggleMobileCanvas: () => void;
  mobileExpandedCanvas?: React.ReactNode;
}

const VERDICT_PILL: Record<VerdictTone, string> = {
  allowed: 'border-emerald-500/45 bg-emerald-500/14 text-emerald-300',
  refused: 'border-rose-500/50 bg-rose-500/14 text-rose-300',
  compromised: 'border-rose-500/55 bg-rose-500/18 text-rose-300',
  pending: 'border-amber-500/45 bg-amber-500/12 text-amber-300',
  info: 'border-cyan-500/45 bg-cyan-500/12 text-cyan-300',
};

export const NarrativePanel: React.FC<NarrativePanelProps> = ({
  chapter,
  stepIndex,
  onStepChange,
  isPlayingMotion,
  onToggleMotion,
  experimentState,
  onControlChange,
  onResetExample,
  onReturnToStory,
  isDivergedFromStory,
  tryItOutcome,
  hasNextChapter,
  onNextChapter,
  predictionSelection,
  onSelectPrediction,
  narration,
  activeCues,
  onPlayNarration,
  onPauseNarration,
  onResumeNarration,
  onReplayNarration,
  onChangeNarrationRate,
  onToggleNarrationSound,
  onTurnOffListening,
  defaultInspector,
  onOpenInspector,
  focusedMiniScene,
  mobileCanvasExpanded,
  onToggleMobileCanvas,
  mobileExpandedCanvas,
}) => {
  const [deeperOpen, setDeeperOpen] = useState(false);
  const [quickCheckAnswer, setQuickCheckAnswer] = useState<'yes' | 'no' | null>(
    null
  );
  const [tryItOpen, setTryItOpen] = useState(false);

  const currentStep = chapter.steps[stepIndex] ?? chapter.steps[0];
  const isLastStep = stepIndex >= chapter.steps.length - 1;
  const isOpeningCalmBeat = Boolean(
    currentStep.startStill && currentStep.primaryActionLabel
  );

  const prediction = currentStep.prediction;
  const predictionResolved = Boolean(predictionSelection);
  const chosenPredictionOption = prediction?.options.find(
    (o) => o.id === predictionSelection
  );

  const visibleControls = currentStep.visibleControlIds
    ? chapter.controls.filter((c) =>
        currentStep.visibleControlIds!.includes(c.id)
      )
    : chapter.controls;

  const hasTryItControls = visibleControls.length > 0;
  // On prediction beats that defer Try It, keep Try It tucked behind a clean button until requested
  const showTryItExpanded =
    hasTryItControls &&
    (!currentStep.deferTryItUntilReveal ? true : predictionResolved && tryItOpen);

  useEffect(() => {
    setDeeperOpen(false);
    setQuickCheckAnswer(null);
    setTryItOpen(false);
  }, [chapter.id, stepIndex]);

  const renderControl = (ctrl: ExperimentControlSpec) => {
    const rawVal = experimentState[ctrl.id];

    if (ctrl.type === 'slider') {
      const numVal = typeof rawVal === 'number' ? rawVal : (ctrl.min ?? 1);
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
                  aria-pressed={active}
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
                  aria-pressed={checked}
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
        btnClass = 'border-rose-500/70 bg-rose-500/20 text-rose-300';
      } else if (!active && isDanger) {
        btnClass =
          'border-rose-500/35 bg-rose-500/8 text-rose-300 hover:bg-rose-500/15';
      } else if (active && isAccent) {
        btnClass = 'border-amber-500/70 bg-amber-500/20 text-amber-300';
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
          aria-pressed={active}
          onClick={() => onControlChange(ctrl.id, !active)}
          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold transition-all ${btnClass}`}
        >
          <span className="flex items-center gap-2">
            {isDanger ? (
              <ShieldAlert className="h-3.5 w-3.5" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>
              {active && ctrl.activeLabel ? ctrl.activeLabel : ctrl.label}
            </span>
          </span>
          <span className="font-mono-tabular rounded border border-current/25 px-1.5 py-0.5 text-[10px] uppercase">
            {active ? 'ON' : 'TRY'}
          </span>
        </button>
      );
    }

    return null;
  };

  const canShowInspectButton =
    !isOpeningCalmBeat &&
    (!prediction || predictionResolved) &&
    Boolean(defaultInspector.http || defaultInspector.token);

  return (
    <section className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
      <div className="space-y-4">
        {/* Quiet Step Progress + Compact Listen Control */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold tracking-wider text-cyan-400 uppercase">
              Step {stepIndex + 1} of {chapter.steps.length}
            </span>
            <div
              className="flex items-center gap-1"
              role="tablist"
              aria-label="Chapter steps"
            >
              {chapter.steps.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Step ${idx + 1}: ${s.title}`}
                  aria-current={idx === stepIndex ? 'step' : undefined}
                  onClick={() => onStepChange(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === stepIndex
                      ? 'w-5 bg-cyan-400'
                      : 'w-1.5 bg-[var(--border-strong)] hover:bg-[var(--text-muted)]'
                  }`}
                />
              ))}
            </div>
          </div>

          <VoiceBar
            cues={activeCues}
            narration={narration}
            onPlay={onPlayNarration}
            onPause={onPauseNarration}
            onResume={onResumeNarration}
            onReplay={onReplayNarration}
            onChangeRate={onChangeNarrationRate}
            onToggleSound={onToggleNarrationSound}
            onTurnOffListening={onTurnOffListening}
            timelineLabel={chapter.timelineLabel}
            timelineSourceUrl={chapter.timelineSourceUrl}
            timelineSourceLabel={chapter.timelineSourceLabel}
          />
        </div>

        {/* Mobile Focused 2–3 Actor Mini-Scene */}
        {focusedMiniScene && (
          <FocusedMiniScene
            scene={focusedMiniScene}
            fullExpanded={mobileCanvasExpanded}
            onToggleExpand={onToggleMobileCanvas}
            expandedContent={mobileExpandedCanvas}
          />
        )}

        {/* ONE Clear Question + Concise Setup */}
        <div className="space-y-3">
          <h1 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
            {currentStep.title}
          </h1>

          {/* On prediction beats after reveal, show the single crisp verdict instead of repeating pre-prediction setup */}
          {prediction && predictionResolved && currentStep.postRevealExplanation ? (
            <div
              className={`rounded-xl border p-3 text-sm font-semibold leading-snug ${
                VERDICT_PILL[defaultInspector.verdictTone ?? 'info']
              }`}
            >
              {defaultInspector.verdictSentence ?? currentStep.postRevealExplanation}
            </div>
          ) : (
            <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
              {currentStep.explanation}
            </p>
          )}

          {/* Opening / Direct Transition Primary CTA */}
          {currentStep.primaryActionLabel && !isLastStep && (
            <button
              type="button"
              onClick={() => onStepChange(stepIndex + 1)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/60 bg-cyan-500/20 px-4 py-2.5 text-sm font-semibold text-cyan-100 transition-colors hover:bg-cyan-500/30"
            >
              <span>{currentStep.primaryActionLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          {/* Unspoiled Prediction Moment */}
          {prediction && (
            <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
              {!predictionResolved && prediction.prompt && (
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  {prediction.prompt}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                {prediction.options.map((opt) => {
                  const chosen = predictionSelection === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={chosen}
                      onClick={() => onSelectPrediction(opt.id)}
                      className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-all ${
                        chosen && opt.isCorrect
                          ? 'border-emerald-500/65 bg-emerald-500/20 text-emerald-300'
                          : chosen && !opt.isCorrect
                            ? 'border-amber-500/65 bg-amber-500/20 text-amber-200'
                            : 'border-[var(--border-strong)] bg-[var(--bg-panel)] text-[var(--text-primary)] hover:border-cyan-500/55'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
                {!predictionResolved && (
                  <button
                    type="button"
                    onClick={() => onSelectPrediction('skip')}
                    className="rounded-lg px-2.5 py-2 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {prediction.skipLabel ?? 'Skip'}
                  </button>
                )}
              </div>

              {predictionResolved && chosenPredictionOption && (
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  <strong
                    className={
                      chosenPredictionOption.isCorrect
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }
                  >
                    {chosenPredictionOption.isCorrect
                      ? 'Right call. '
                      : 'Not quite. '}
                  </strong>
                  {chosenPredictionOption.feedback}
                </p>
              )}
            </div>
          )}

          {/* Concise Teaching Distinction (only on beats where it directly resolves confusion) */}
          {(currentStep.teachingNote || currentStep.quickCheck) && (!prediction || predictionResolved) && (
            <div className="rounded-xl border border-cyan-500/28 bg-cyan-500/7 p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              {currentStep.teachingNote}

              {currentStep.quickCheck && (
                <div className="mt-2.5 border-t border-cyan-500/20 pt-2">
                  <div className="font-medium text-[var(--text-primary)]">
                    {currentStep.quickCheck.question}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-pressed={quickCheckAnswer === 'yes'}
                      onClick={() => setQuickCheckAnswer('yes')}
                      className={`rounded border px-2.5 py-1 text-[11px] font-semibold ${
                        quickCheckAnswer === 'yes'
                          ? 'border-cyan-500/60 bg-cyan-500/20 text-cyan-200'
                          : 'border-[var(--border-strong)] bg-[var(--bg-panel)] text-[var(--text-secondary)]'
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      aria-pressed={quickCheckAnswer === 'no'}
                      onClick={() => setQuickCheckAnswer('no')}
                      className={`rounded border px-2.5 py-1 text-[11px] font-semibold ${
                        quickCheckAnswer === 'no'
                          ? 'border-cyan-500/60 bg-cyan-500/20 text-cyan-200'
                          : 'border-[var(--border-strong)] bg-[var(--bg-panel)] text-[var(--text-secondary)]'
                      }`}
                    >
                      No
                    </button>
                  </div>
                  {quickCheckAnswer && (
                    <p className="mt-1.5 text-[11.5px] text-[var(--text-primary)]">
                      <strong
                        className={
                          (quickCheckAnswer === 'yes') ===
                          currentStep.quickCheck.yesIsCorrect
                            ? 'text-emerald-400'
                            : 'text-amber-300'
                        }
                      >
                        {(quickCheckAnswer === 'yes') ===
                        currentStep.quickCheck.yesIsCorrect
                          ? 'Correct. '
                          : 'Not quite. '}
                      </strong>
                      {currentStep.quickCheck.explanation}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Clean Action Row: Inspect Exchange Drawer + Deferred "Try another token" Toggle */}
          {(canShowInspectButton ||
            (currentStep.deferTryItUntilReveal &&
              predictionResolved &&
              hasTryItControls)) && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {canShowInspectButton && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenInspector(currentStep.inspectDefaultTab ?? 'verdict')
                  }
                  className="flex items-center gap-1.5 rounded-lg border border-cyan-500/45 bg-cyan-500/12 px-3 py-2 text-xs font-semibold text-cyan-300 transition-colors hover:bg-cyan-500/22"
                >
                  <FileSearch className="h-3.5 w-3.5" />
                  <span>
                    {currentStep.inspectButtonLabel ?? 'Inspect exchange'}
                  </span>
                </button>
              )}

              {currentStep.deferTryItUntilReveal &&
                predictionResolved &&
                hasTryItControls && (
                  <button
                    type="button"
                    aria-expanded={tryItOpen}
                    onClick={() => setTryItOpen((v) => !v)}
                    className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      tryItOpen
                        ? 'border-amber-500/55 bg-amber-500/15 text-amber-200'
                        : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-amber-500/45'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>
                      {tryItOpen
                        ? 'Hide controls'
                        : (currentStep.tryItButtonLabel ?? 'Try another case')}
                    </span>
                  </button>
                )}
            </div>
          )}

          {/* Contextual "Try it" Controls */}
          {showTryItExpanded && (
            <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  Try it
                </span>
                <div className="flex items-center gap-1.5">
                  {isDivergedFromStory && (
                    <button
                      type="button"
                      onClick={onReturnToStory}
                      className="rounded-md border border-cyan-500/40 bg-cyan-500/12 px-2 py-0.5 text-[10.5px] font-semibold text-cyan-300 hover:bg-cyan-500/20"
                    >
                      Return to story
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onResetExample}
                    className="flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              {currentStep.tryItPrompt && (
                <p className="text-[11.5px] text-[var(--text-secondary)]">
                  {currentStep.tryItPrompt}
                </p>
              )}

              <div className="space-y-2.5">
                {visibleControls.map((ctrl) => renderControl(ctrl))}
              </div>

              {tryItOutcome && (
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text-primary)]">
                  {tryItOutcome}
                </div>
              )}
            </div>
          )}

          {/* Collapsible Go Deeper */}
          {currentStep.architectNote && !isOpeningCalmBeat && (
            <div className="border-t border-[var(--border-subtle)] pt-2">
              <button
                type="button"
                aria-expanded={deeperOpen}
                onClick={() => setDeeperOpen((v) => !v)}
                className="flex w-full items-center justify-between text-[11.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <span>Go deeper</span>
                {deeperOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
              {deeperOpen && (
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
                  {currentStep.architectNote}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Minimal Quiet Footer: Back / Next / Continue + Motion Toggle (hidden on calm Beat 1 opening) */}
      <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
        {isLastStep && hasNextChapter && (
          <button
            type="button"
            onClick={onNextChapter}
            className="flex w-full items-center justify-between rounded-xl border border-amber-500/50 bg-amber-500/14 px-3.5 py-2.5 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/22"
          >
            <span>Continue to Chapter {chapter.number + 1}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}

        {!isOpeningCalmBeat && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onStepChange(Math.max(0, stepIndex - 1))}
                disabled={stepIndex === 0}
                className="flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>

              {!isLastStep && (
                <button
                  type="button"
                  onClick={() =>
                    onStepChange(Math.min(chapter.steps.length - 1, stepIndex + 1))
                  }
                  className="flex h-8 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-cyan-500/50"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              aria-pressed={isPlayingMotion}
              onClick={onToggleMotion}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
            >
              {isPlayingMotion ? (
                <>
                  <Pause className="h-3 w-3" />
                  <span>Pause arrows</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  <span>Animate arrows</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
