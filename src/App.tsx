import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { TopologyCanvas } from './components/canvas/TopologyCanvas';
import { NarrativePanel } from './components/inspector/NarrativePanel';
import { ComparisonMatrix } from './components/inspector/ComparisonMatrix';
import { TokenXRay } from './components/inspector/TokenXRay';
import { ChapterNav } from './components/layout/ChapterNav';
import { ALL_CHAPTERS } from './data/chapters';
import type { InspectorTargetData } from './lib/sceneTypes';

function readUrlLocation(): { chapter: number; step: number } {
  if (typeof window === 'undefined') {
    return { chapter: 1, step: 0 };
  }
  const params = new URLSearchParams(window.location.search);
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
  return { chapter: validChapter, step: validStep };
}

export const App: React.FC = () => {
  const initialLoc = useMemo(() => readUrlLocation(), []);
  const [activeChapterNumber, setActiveChapterNumber] = useState<number>(
    initialLoc.chapter
  );
  const [stepIndex, setStepIndex] = useState<number>(initialLoc.step);
  const [mode, setMode] = useState<'guided' | 'sandbox'>('guided');
  const [isDark, setIsDark] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [autoStoryActive, setAutoStoryActive] = useState<boolean>(false);
  const [showStartPrompt, setShowStartPrompt] = useState<boolean>(
    initialLoc.chapter === 1 && initialLoc.step === 0
  );

  // Per-chapter experiment state map so user tweaks & URL deep links initialize cleanly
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

  const [pinnedInspector, setPinnedInspector] =
    useState<InspectorTargetData | null>(null);

  const activeChapter = useMemo(
    () =>
      ALL_CHAPTERS.find((c) => c.number === activeChapterNumber) ??
      ALL_CHAPTERS[0],
    [activeChapterNumber]
  );

  const activeExperimentState =
    chapterStates[activeChapter.number] ?? activeChapter.initialState;

  const scene = useMemo(
    () => activeChapter.resolveScene(activeExperimentState, stepIndex),
    [activeChapter, activeExperimentState, stepIndex]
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
      setActiveChapterNumber(loc.chapter);
      setStepIndex(loc.step);
      setPinnedInspector(null);
      const target = ALL_CHAPTERS.find((c) => c.number === loc.chapter);
      if (target?.onStepEnter) {
        setChapterStates((prev) => ({
          ...prev,
          [loc.chapter]: target.onStepEnter!(
            loc.step,
            prev[loc.chapter] ?? target.initialState
          ),
        }));
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Sync active chapter & step to URL query string (?chapter=X&step=Y)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('chapter', String(activeChapterNumber));
    params.set('step', String(stepIndex + 1));
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', nextUrl);
  }, [activeChapterNumber, stepIndex]);

  const handleSelectChapter = useCallback(
    (nextChapterNumber: number) => {
      const target = ALL_CHAPTERS.find(
        (c) => c.number === nextChapterNumber && c.implemented
      );
      if (!target) return;
      setActiveChapterNumber(nextChapterNumber);
      setStepIndex(0);
      setPinnedInspector(null);
      setShowStartPrompt(false);
      if (mode === 'guided' && target.onStepEnter) {
        setChapterStates((prev) => ({
          ...prev,
          [nextChapterNumber]: target.onStepEnter!(
            0,
            prev[nextChapterNumber] ?? target.initialState
          ),
        }));
      }
    },
    [mode]
  );

  const handleStepChange = useCallback(
    (nextStep: number) => {
      const clamped = Math.max(
        0,
        Math.min(activeChapter.steps.length - 1, nextStep)
      );
      setStepIndex(clamped);
      setPinnedInspector(null);
      setShowStartPrompt(false);

      if (mode === 'guided' && activeChapter.onStepEnter) {
        setChapterStates((prev) => ({
          ...prev,
          [activeChapter.number]: activeChapter.onStepEnter!(
            clamped,
            prev[activeChapter.number] ?? activeChapter.initialState
          ),
        }));
      }
    },
    [activeChapter, mode]
  );

  const handleControlChange = useCallback(
    (controlId: string, value: unknown) => {
      setShowStartPrompt(false);
      setAutoStoryActive(false);
      setPinnedInspector(null);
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
    [activeChapter]
  );

  // Optional auto-story timer when user clicks "Start the Story"
  useEffect(() => {
    if (!autoStoryActive || !isPlaying || mode !== 'guided') {
      return;
    }
    const intervalMs = 5500 / playbackSpeed;
    const timer = window.setTimeout(() => {
      if (stepIndex < activeChapter.steps.length - 1) {
        handleStepChange(stepIndex + 1);
      } else {
        setAutoStoryActive(false);
      }
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [
    autoStoryActive,
    isPlaying,
    mode,
    playbackSpeed,
    stepIndex,
    activeChapter.steps.length,
    handleStepChange,
  ]);

  // Keyboard navigation: Left / Right arrows for steps, Space for Play/Pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setAutoStoryActive(false);
        handleStepChange(stepIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setAutoStoryActive(false);
        handleStepChange(stepIndex - 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStepChange, stepIndex]);

  const nextUnlockedChapter = useMemo(
    () =>
      ALL_CHAPTERS.find(
        (c) => c.number === activeChapter.number + 1 && c.implemented
      ),
    [activeChapter.number]
  );

  const displayedInspector = pinnedInspector ?? scene.defaultInspector;

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden overflow-y-auto bg-[var(--bg-app)] text-[var(--text-primary)] lg:h-screen lg:overflow-hidden">
      {/* Slim Top Bar */}
      <ChapterNav
        chapters={ALL_CHAPTERS}
        activeChapterNumber={activeChapterNumber}
        onSelectChapter={handleSelectChapter}
        mode={mode}
        onChangeMode={(nextMode) => {
          setMode(nextMode);
          setAutoStoryActive(false);
        }}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
      />

      {/* Main Split Workspace: 65% Topology Canvas | 35% Narrative & X-Ray */}
      <main className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        {/* Left / Center Stage (65%) */}
        <div className="relative h-[52vh] min-h-[340px] shrink-0 lg:h-auto lg:flex-1 lg:w-[65%]">
          <TopologyCanvas
            scene={scene}
            isPlaying={isPlaying}
            playbackSpeed={playbackSpeed}
            selectedInspectorId={
              pinnedInspector ? pinnedInspector.id : scene.defaultInspector.id
            }
            onSelectInspector={(target) => {
              setAutoStoryActive(false);
              setPinnedInspector(target);
            }}
          />

          {/* Subtle 1-Click "Start the Story" Entry Pill on Chapter 1 Step 1 */}
          {showStartPrompt && activeChapterNumber === 1 && stepIndex === 0 && (
            <div className="pointer-events-none absolute bottom-13 left-1/2 z-20 -translate-x-1/2">
              <button
                type="button"
                onClick={() => {
                  setShowStartPrompt(false);
                  setIsPlaying(true);
                  setAutoStoryActive(true);
                  handleStepChange(1);
                }}
                className="pointer-events-auto flex items-center gap-2 rounded-full border border-cyan-400/50 bg-[var(--bg-panel)]/95 px-4 py-2 text-xs font-semibold text-cyan-300 shadow-lg backdrop-blur-md transition-transform hover:scale-103 hover:border-cyan-400"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Start the Story: Scale the Mesh</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Panel (35%): Narrative + Live Packet & Token X-Ray */}
        <aside
          className="flex min-h-0 w-full flex-col border-t border-[var(--border-subtle)] lg:w-[35%] lg:max-w-[490px] lg:min-w-[380px] lg:border-t-0 lg:border-l"
          style={{ backgroundColor: 'var(--bg-panel)' }}
        >
          <NarrativePanel
            chapter={activeChapter}
            stepIndex={stepIndex}
            onStepChange={(idx) => {
              setAutoStoryActive(false);
              handleStepChange(idx);
            }}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            playbackSpeed={playbackSpeed}
            onChangeSpeed={setPlaybackSpeed}
            experimentState={activeExperimentState}
            onControlChange={handleControlChange}
            hasNextChapter={Boolean(nextUnlockedChapter)}
            onNextChapter={() => {
              if (nextUnlockedChapter) {
                handleSelectChapter(nextUnlockedChapter.number);
              }
            }}
            mode={mode}
          />

          {scene.comparison && (
            <ComparisonMatrix matrix={scene.comparison} />
          )}

          <TokenXRay
            target={displayedInspector}
            isPinned={Boolean(pinnedInspector)}
            onResetPin={() => setPinnedInspector(null)}
          />
        </aside>
      </main>
    </div>
  );
};

export default App;
