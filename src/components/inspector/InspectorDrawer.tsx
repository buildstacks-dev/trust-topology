import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { InspectorTargetData } from '../../lib/sceneTypes';
import { TokenXRay } from './TokenXRay';

interface InspectorDrawerProps {
  open: boolean;
  onClose: () => void;
  target: InspectorTargetData;
  initialTab?: 'verdict' | 'http' | 'credential';
  isPinned: boolean;
  onResetPin: () => void;
}

export const InspectorDrawer: React.FC<InspectorDrawerProps> = ({
  open,
  onClose,
  target,
  initialTab = 'verdict',
  isPinned,
  onResetPin,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Exchange inspector"
      className="fixed inset-0 z-40 flex justify-end bg-black/45 backdrop-blur-[1px] lg:absolute lg:inset-0 lg:bg-transparent lg:backdrop-blur-none"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[var(--border-strong)] bg-[var(--bg-panel)] shadow-2xl lg:max-w-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2.5">
          <span className="text-xs font-bold tracking-wide text-[var(--text-primary)]">
            Exchange Inspector
          </span>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" />
            <span>Close</span>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <TokenXRay
            target={target}
            initialTab={initialTab}
            isPinned={isPinned}
            onResetPin={onResetPin}
          />
        </div>
      </div>
    </div>
  );
};
