import React from 'react';
import { ArrowRight } from 'lucide-react';
import type {
  InspectorTargetData,
  StationaryExchangeRow,
  VerdictTone,
} from '../../lib/sceneTypes';

interface ExchangeListProps {
  exchanges: StationaryExchangeRow[];
  selectedInspectorId: string | null;
  onSelectExchange: (target: InspectorTargetData) => void;
}

const VERDICT_BADGE_STYLES: Record<VerdictTone, string> = {
  allowed: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-400',
  refused: 'border-rose-500/50 bg-rose-500/15 text-rose-400',
  compromised: 'border-rose-500/55 bg-rose-500/18 text-rose-300',
  pending: 'border-amber-500/45 bg-amber-500/15 text-amber-400',
  info: 'border-cyan-500/45 bg-cyan-500/15 text-cyan-400',
};

export const ExchangeList: React.FC<ExchangeListProps> = ({
  exchanges,
  selectedInspectorId,
  onSelectExchange,
}) => {
  if (!exchanges.length) return null;

  return (
    <div
      aria-label="Active exchanges"
      className="border-t border-[var(--border-subtle)] bg-[var(--bg-panel)]/95 px-3 py-2"
    >
      <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
        <span>Active Exchanges (Stationary Index)</span>
        <span className="font-normal normal-case">
          Select any row to inspect sender, receiver &amp; verdict
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {exchanges.map((row) => {
          const isSelected = selectedInspectorId === row.inspector.id;
          return (
            <button
              key={row.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectExchange(row.inspector)}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                isSelected
                  ? 'border-cyan-500/60 bg-cyan-500/14 text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="font-semibold text-[var(--text-primary)]">
                {row.sender}
              </span>
              <ArrowRight className="h-3 w-3 text-[var(--text-muted)]" />
              <span className="font-semibold text-[var(--text-primary)]">
                {row.receiver}
              </span>
              <span className="text-[var(--text-muted)]">·</span>
              <span className="font-mono-tabular text-[11px]">
                {row.operation}
              </span>
              <span
                className={`ml-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                  VERDICT_BADGE_STYLES[row.verdictTone]
                }`}
              >
                {row.verdictLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
