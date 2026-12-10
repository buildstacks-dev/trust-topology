import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TopologyCanvas } from './components/canvas/TopologyCanvas';
import { NarrativePanel } from './components/inspector/NarrativePanel';
import { ComparisonMatrix } from './components/inspector/ComparisonMatrix';
import { InspectorDrawer } from './components/inspector/InspectorDrawer';
import { ChapterNav } from './components/layout/ChapterNav';
import { LandingView } from './components/layout/LandingView';
import { ALL_CHAPTERS } from './data/chapters';
import { useNarration } from './lib/narration';
import type { InspectorTargetData } from './lib/sceneTypes';

function readUrlLocation(): {
  hasChapterParam: boolean;
  chapter: number;
  step: number;
} {
  if (typeof window === 'undefined') {
    return { hasChapterParam: false, chapter: 1, step: 0 };
  }
  const params = new URLSearchParams(window.location.search);
  const hasChapterParam = params.has('chapter');
  const chNum = Number(params.get('chapter') ?? '1');
  const stepNum = Number(params.get('step') ?? '1');

  const validChapter = ALL_CHAPTERS.find(
    (c) => c.number === chNum && c.implemented
  )
    ? chNum
    : 1;
  const chObj =
    ALL_CHAPTERS.find((c) => c.number === validChapter) ?? ALL_CHAPTERS[0];
  const validStep = Math.max(
    0,
    Math.min(chObj.steps.length - 1, (isNaN(stepNum) ? 1 : stepNum) - 1)
  );
  return { hasChapterParam, chapter: validChapter, step: validStep };
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isInteractiveElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    tag === 'BUTTON' ||
    tag === 'A'
  ) {
    return true;
  }
  if (el.isContentEditable) return true;
  const role = el.getAttribute('role');
  return (
    role === 'button' ||
    role === 'tab' ||
    role === 'slider' ||
    role === 'menuitem'
  );
}

export const App: React.FC = () => {
  const initialLoc = useMemo(() => readUrlLocation(), []);
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);

  const [showLanding, setShowLanding] = useState<boolean>(
    !initialLoc.hasChapterParam
  );
  const [activeChapterNumber, setActiveChapterNumber] = useState<number>(
    initialLoc.chapter
  );
  const [stepIndex, setStepIndex] = useState<number>(initialLoc.step);
  const [isDark, setIsDark] = useState<boolean>(true);
  const [mobileCanvasExpanded, setMobileCanvasExpanded] =
    useState<boolean>(false);

  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [inspectorInitialTab, setInspectorInitialTab] = useState<
    'verdict' | 'http' | 'credential'
  >('verdict');

  const initialChapter =
    ALL_CHAPTERS.find((c) => c.number === initialLoc.chapter) ??
    ALL_CHAPTERS[0];
  const initialStep = initialChapter.steps[initialLoc.step];

  const [isPlayingMotion, setIsPlayingMotion] = useState<boolean>(
    !reducedMotion && !initialStep?.startStill
  );

  const [chapterStates, setChapterStates] = useState<
    Record<number, Record<string, unknown>>
  >(() => {
    const init: Record<number, Record<string, unknown>> = {};
    for (const ch of ALL_CHAPTERS) {
      const base = { ...ch.initialState };
      init[ch.number] =
        ch.number === initialLoc.chapter && ch.onStepEnter
          ? ch.onStepEnter(initialLoc.step, base)
          : base;
    }
    return init;
  });

  const [predictions, setPredictions] = useState<Record<string, string>>({});
  const [isDivergedFromStory, setIsDivergedFromStory] =
    useState<boolean>(false);
  const [pinnedInspector, setPinnedInspector] =
    useState<InspectorTargetData | null>(null);

  const activeChapter = useMemo(
    () =>
      ALL_CHAPTERS.find((c) => c.number === activeChapterNumber) ??
      ALL_CHAPTERS[0],
    [activeChapterNumber]
  );

  const currentStep = activeChapter.steps[stepIndex] ?? activeChapter.steps[0];
  const nextStepObj = activeChapter.steps[stepIndex + 1];
  const activeExperimentState =
    chapterStates[activeChapter.number] ?? activeChapter.initialState;

  const currentPredictionSelection = currentStep.prediction
    ? (predictions[currentStep.prediction.id] ?? null)
    : null;
  const predictionResolved = Boolean(currentPredictionSelection);

  const scene = useMemo(
    () =>
      activeChapter.resolveScene(activeExperimentState, stepIndex, {
        predictionResolved,
      }),
    [activeChapter, activeExperimentState, stepIndex, predictionResolved]
  );

  // Switch active audio take cleanly to revealAudioSrc once prediction is answered
  const activeAudioSrc =
    predictionResolved && currentStep.revealAudioSrc
      ? currentStep.revealAudioSrc
      : currentStep.audioSrc;

  const activeCues = useMemo(() => {
    if (predictionResolved && currentStep.revealCues?.length) {
      return currentStep.revealCues;
    }
    return currentStep.cues ?? [];
  }, [currentStep.cues, currentStep.revealCues, predictionResolved]);

  // Pre-buffer next scene's audio (or reveal audio while waiting for prediction!)
  const nextAudioSrc =
    !predictionResolved && currentStep.revealAudioSrc
      ? currentStep.revealAudioSrc
      : nextStepObj?.audioSrc;

  const narrationController = useNarration({
    audioSrc: activeAudioSrc,
    nextAudioSrc,
    cues: activeCues,
  });

  // Track chapter-level continuous listening across step changes & prediction reveals
  const prevClipKeyRef = useRef<string>(
    `${activeChapterNumber}:${stepIndex}:${predictionResolved}`
  );

  useEffect(() => {
    const clipKey = `${activeChapterNumber}:${stepIndex}:${predictionResolved}`;
    if (clipKey === prevClipKeyRef.current) return;
    prevClipKeyRef.current = clipKey;

    narrationController.stopTransport();

    if (narrationController.state.listeningEnabled && activeAudioSrc) {
      const timer = window.setTimeout(() => {
        narrationController.playFromCue(0, true);
      }, 140);
      return () => window.clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChapterNumber, stepIndex, predictionResolved, activeAudioSrc]);

  const goToStep = useCallback(
    (nextStep: number, chapterObj = activeChapter) => {
      const clamped = Math.max(
        0,
        Math.min(chapterObj.steps.length - 1, nextStep)
      );
      const targetStep = chapterObj.steps[clamped];
      setStepIndex(clamped);
      setPinnedInspector(null);
      setInspectorOpen(false);
      setIsDivergedFromStory(false);
      setIsPlayingMotion(!reducedMotion && !targetStep?.startStill);

      if (chapterObj.onStepEnter) {
        setChapterStates((prev) => ({
          ...prev,
          [chapterObj.number]: chapterObj.onStepEnter!(
            clamped,
            prev[chapterObj.number] ?? chapterObj.initialState
          ),
        }));
      }
    },
    [activeChapter, reducedMotion]
  );

  // Sync Dark / Light class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Listen to browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      const loc = readUrlLocation();
      if (!loc.hasChapterParam) {
        narrationController.stopTransport();
        setShowLanding(true);
        return;
      }
      const target =
        ALL_CHAPTERS.find((c) => c.number === loc.chapter) ?? ALL_CHAPTERS[0];
      setShowLanding(false);
      setActiveChapterNumber(loc.chapter);
      goToStep(loc.step, target);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [goToStep, narrationController]);

  // Sync active chapter & step to URL query string (?chapter=X&step=Y) when inside a chapter
  useEffect(() => {
    if (showLanding) {
      if (window.location.search) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      return;
    }
    const params = new URLSearchParams(window.location.search);
    params.set('chapter', String(activeChapterNumber));
    params.set('step', String(stepIndex + 1));
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', nextUrl);
  }, [showLanding, activeChapterNumber, stepIndex]);

  const handleSelectChapter = useCallback(
    (nextChapterNumber: number) => {
      const target = ALL_CHAPTERS.find(
        (c) => c.number === nextChapterNumber && c.implemented
      );
      if (!target) return;
      setShowLanding(false);
      setActiveChapterNumber(nextChapterNumber);
      goToStep(0, target);
    },
    [goToStep]
  );

  const handleGoHome = useCallback(() => {
    narrationController.stopTransport();
    setInspectorOpen(false);
    setShowLanding(true);
  }, [narrationController]);

  const handleStepChange = useCallback(
    (nextStep: number) => {
      goToStep(nextStep);
    },
    [goToStep]
  );

  const handleControlChange = useCallback(
    (controlId: string, value: unknown) => {
      narrationController.pause();
      setPinnedInspector(null);
      setIsDivergedFromStory(true);
      setChapterStates((prev) => {
        const current =
          prev[activeChapter.number] ?? activeChapter.initialState;
        const updated = activeChapter.onControlAction
          ? activeChapter.onControlAction(controlId, value, current)
          : { ...current, [controlId]: value };
        return {
          ...prev,
          [activeChapter.number]: updated,
        };
      });
    },
    [activeChapter, narrationController]
  );

  const handleResetExample = useCallback(() => {
    narrationController.pause();
    setPinnedInspector(null);
    setIsDivergedFromStory(false);
    if (currentStep.prediction) {
      setPredictions((prev) => {
        const next = { ...prev };
        delete next[currentStep.prediction!.id];
        return next;
      });
    }
    setChapterStates((prev) => ({
      ...prev,
      [activeChapter.number]: activeChapter.onStepEnter
        ? activeChapter.onStepEnter(stepIndex, activeChapter.initialState)
        : { ...activeChapter.initialState },
    }));
  }, [activeChapter, currentStep.prediction, narrationController, stepIndex]);

  const handleReturnToStory = useCallback(() => {
    setPinnedInspector(null);
    setIsDivergedFromStory(false);
    if (activeChapter.onStepEnter) {
      setChapterStates((prev) => ({
        ...prev,
        [activeChapter.number]: activeChapter.onStepEnter!(
          stepIndex,
          activeChapter.initialState
        ),
      }));
    }
  }, [activeChapter, stepIndex]);

  const handleSelectPrediction = useCallback(
    (optionId: string) => {
      const pred = currentStep.prediction;
      if (!pred) return;
      setPredictions((prev) => ({ ...prev, [pred.id]: optionId }));
      setPinnedInspector(null);
      if (pred.revealStatePatch) {
        setChapterStates((prev) => ({
          ...prev,
          [activeChapter.number]: {
            ...(prev[activeChapter.number] ?? activeChapter.initialState),
            ...pred.revealStatePatch,
          },
        }));
      }
      if (!reducedMotion) {
        setIsPlayingMotion(true);
      }
    },
    [activeChapter, currentStep.prediction, reducedMotion]
  );

  const handleOpenInspectorWithTarget = useCallback(
    (
      target: InspectorTargetData | null,
      tab: 'verdict' | 'http' | 'credential' = 'verdict'
    ) => {
      if (!target) {
        setPinnedInspector(null);
        return;
      }
      setPinnedInspector(target);
      setInspectorInitialTab(tab);
      setInspectorOpen(true);
    },
    []
  );

  // Properly scoped keyboard navigation: Left/Right only when inside a chapter and not in interactive controls
  useEffect(() => {
    if (showLanding) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isInteractiveElement(e.target)) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStepChange(stepIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStepChange(stepIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showLanding, handleStepChange, stepIndex]);

  const nextUnlockedChapter = useMemo(
    () =>
      ALL_CHAPTERS.find(
        (c) => c.number === activeChapter.number + 1 && c.implemented
      ),
    [activeChapter.number]
  );

  const displayedInspector = pinnedInspector ?? scene.defaultInspector;

  if (showLanding) {
    return (
      <LandingView
        chapters={ALL_CHAPTERS}
        onStartFromBasics={() => handleSelectChapter(1)}
        onSelectChapter={handleSelectChapter}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
      />
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden overflow-y-auto bg-[var(--bg-app)] text-[var(--text-primary)] lg:h-screen lg:overflow-hidden">
      {/* Slim Single-Row Header with Searchable Named Chapters Menu */}
      <ChapterNav
        chapters={ALL_CHAPTERS}
        activeChapterNumber={activeChapterNumber}
        onSelectChapter={handleSelectChapter}
        onGoHome={handleGoHome}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
      />

      {/* Main Responsive Split Workspace */}
      <main className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        {/* Desktop Full Topology Stage (63%) */}
        <div className="relative hidden shrink-0 lg:flex lg:h-auto lg:w-[63%] lg:flex-1">
          <TopologyCanvas
            scene={scene}
            isPlaying={isPlayingMotion}
            playbackSpeed={1}
            selectedInspectorId={
              inspectorOpen ? displayedInspector.id : null
            }
            onSelectInspector={(target) => {
              handleOpenInspectorWithTarget(target, 'verdict');
            }}
            highlightedNodeIds={
              narrationController.state.activeCue?.highlightNodes
            }
            highlightedEdgeIds={
              narrationController.state.activeCue?.highlightEdges
            }
          />
        </div>

        {/* Calm Single-Job Right Panel (37%) + On-Demand Slide-Over Inspector Drawer */}
        <aside
          className="relative flex min-h-0 w-full flex-col border-[var(--border-subtle)] lg:w-[37%] lg:max-w-[500px] lg:min-w-[390px] lg:overflow-y-auto lg:border-l"
          style={{ backgroundColor: 'var(--bg-panel)' }}
        >
          <NarrativePanel
            chapter={activeChapter}
            stepIndex={stepIndex}
            onStepChange={handleStepChange}
            isPlayingMotion={isPlayingMotion}
            onToggleMotion={() => setIsPlayingMotion((p) => !p)}
            experimentState={activeExperimentState}
            onControlChange={handleControlChange}
            onResetExample={handleResetExample}
            onReturnToStory={handleReturnToStory}
            isDivergedFromStory={isDivergedFromStory}
            tryItOutcome={scene.tryItOutcome}
            hasNextChapter={Boolean(nextUnlockedChapter)}
            onNextChapter={() => {
              if (nextUnlockedChapter) {
                handleSelectChapter(nextUnlockedChapter.number);
              }
            }}
            predictionSelection={currentPredictionSelection}
            onSelectPrediction={handleSelectPrediction}
            narration={narrationController.state}
            activeCues={activeCues}
            onPlayNarration={(idx) => narrationController.playFromCue(idx ?? 0, true)}
            onPauseNarration={narrationController.pause}
            onResumeNarration={narrationController.resume}
            onReplayNarration={narrationController.replayClip}
            onChangeNarrationRate={narrationController.changeRate}
            onToggleNarrationSound={narrationController.toggleSound}
            onTurnOffListening={narrationController.turnOffListening}
            defaultInspector={scene.defaultInspector}
            onOpenInspector={(tab = 'verdict') => {
              setPinnedInspector(null);
              setInspectorInitialTab(tab);
              setInspectorOpen(true);
            }}
            focusedMiniScene={scene.focusedMiniScene}
            mobileCanvasExpanded={mobileCanvasExpanded}
            onToggleMobileCanvas={() => setMobileCanvasExpanded((v) => !v)}
            mobileExpandedCanvas={
              <TopologyCanvas
                scene={scene}
                isPlaying={isPlayingMotion}
                playbackSpeed={1}
                selectedInspectorId={
                  inspectorOpen ? displayedInspector.id : null
                }
                onSelectInspector={(target) => {
                  handleOpenInspectorWithTarget(target, 'verdict');
                }}
                highlightedNodeIds={
                  narrationController.state.activeCue?.highlightNodes
                }
                highlightedEdgeIds={
                  narrationController.state.activeCue?.highlightEdges
                }
              />
            }
          />

          {scene.comparison && <ComparisonMatrix matrix={scene.comparison} />}

          {/* On-Demand Exchange Inspector Drawer (closed by default; returns cleanly to same scene) */}
          <InspectorDrawer
            open={inspectorOpen}
            onClose={() => setInspectorOpen(false)}
            target={displayedInspector}
            initialTab={inspectorInitialTab}
            isPinned={Boolean(pinnedInspector)}
            onResetPin={() => setPinnedInspector(null)}
          />
        </aside>
      </main>
    </div>
  );
};

export default App;
