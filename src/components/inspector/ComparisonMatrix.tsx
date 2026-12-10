import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Table2 } from 'lucide-react';
import type { ComparisonMatrixSpec } from '../../lib/sceneTypes';

interface ComparisonMatrixProps {
  matrix: ComparisonMatrixSpec;
}

export const ComparisonMatrix: React.FC<ComparisonMatrixProps> = ({
  matrix,
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border-b border-[var(--border-subtle)] px-3.5 py-2.5">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between text-left text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
      >
        <span className="flex items-center gap-1.5">
          <Table2 className="h-3.5 w-3.5 text-cyan-400" />
          <span>{matrix.title}</span>
        </span>
        <span className="flex items-center gap-1 text-[11px] text-cyan-400">
          <span>{expanded ? 'Hide Matrix' : 'Compare Matrix'}</span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="mt-2.5 overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)]">
          <table className="w-full border-collapse text-left text-[11px]">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                <th className="px-2.5 py-1.5 font-semibold text-[var(--text-muted)]">
                  Property
                </th>
                {matrix.columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-2.5 py-1.5 font-semibold ${
                      col.highlight
                        ? 'bg-cyan-500/12 text-cyan-300'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.rows.map((row) => (
                <tr
                  key={row.dimension}
                  className="border-b border-[var(--border-subtle)] last:border-b-0"
                >
                  <td className="px-2.5 py-1.5 font-medium text-[var(--text-secondary)]">
                    {row.dimension}
                  </td>
                  {matrix.columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-2.5 py-1.5 font-mono-tabular text-[10.5px] ${
                        col.highlight
                          ? 'bg-cyan-500/6 font-medium text-[var(--text-primary)]'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {row.values[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
