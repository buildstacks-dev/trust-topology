import React from 'react';
import { ArrowRight, Maximize2, Minimize2 } from 'lucide-react';
import type { FocusedMiniSceneSpec, VerdictTone } from '../../lib/sceneTypes';

interface FocusedMiniSceneProps {
  scene: FocusedMiniSceneSpec;
  fullExpanded: boolean;
  onToggleExpand: () => void;
  expandedContent?: React.ReactNode;
}

const VERDICT_PILL: Record<VerdictTone, string> = {
  allowed: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-400',
  refused: 'border-rose-500/50 bg-rose-500/15 text-rose-400',
  compromised: 'border-rose-500/55 bg-rose-500/18 text-rose-300',
  pending: 'border-amber-500/45 bg-amber-500/15 text-amber-400',
  info: 'border-cyan-500/45 bg-cyan-500/15 text-cyan-400',
};

export const FocusedMiniScene: React.FC<FocusedMiniSceneProps> = ({
  scene,
  fullExpanded,
  onToggleExpand,
  expandedContent,
}) => {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 lg:hidden">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
          {scene.title}
        </span>
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={fullExpanded}
          className="flex shrink-0 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2 py-1 text-[11px] font-medium text-cyan-400"
        >
          {fullExpanded ? (
            <>
              <Minimize2 className="h-3 w-3" />
              <span>Hide topology</span>
            </>
          ) : (
            <>
              <Maximize2 className="h-3 w-3" />
              <span>Expand full topology</span>
            </>
          )}
        </button>
      </div>

      {/* Large legible 2- or 3-actor strip for phone viewports */}
      <div className="mt-2 flex items-center justify-between gap-1">
        {scene.actors.map((actor, idx) => (
          <React.Fragment key={`${actor.label}-${idx}`}>
            <div className="min-w-0 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-panel)] px-1.5 py-1.5 text-center">
              <div className="truncate text-[11px] font-bold text-[var(--text-primary)]">
                {actor.label}
              </div>
              {actor.badge && (
                <div className="mt-0.5 truncate font-mono-tabular text-[9.5px] text-[var(--text-secondary)]">
                  {actor.badge}
                </div>
              )}
            </div>
            {idx < scene.actors.length - 1 && (
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-[var(--border-subtle)] pt-1.5 text-xs">
        <span className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
          {scene.arrowLabel}
        </span>
        <span
          className={`rounded border px-2 py-0.5 text-[10.5px] font-semibold ${
            VERDICT_PILL[scene.verdictTone]
          }`}
        >
          {scene.verdictLabel}
        </span>
      </div>

      {/* Inline expandable full topology right underneath the toggle on phone! */}
      {fullExpanded && expandedContent && (
        <div className="mt-2.5 h-[360px] w-full overflow-hidden rounded-lg border border-[var(--border-subtle)]">
          {expandedContent}
        </div>
      )}
    </div>
  );
};
