import React, { useEffect, useState } from 'react';
import { Code2, Eye, FileJson, Info, RotateCcw } from 'lucide-react';
import type { ClaimAnnotation, InspectorTargetData } from '../../lib/sceneTypes';

interface TokenXRayProps {
  target: InspectorTargetData;
  isPinned: boolean;
  onResetPin: () => void;
}

type XRayTab = 'summary' | 'http' | 'token';

export const TokenXRay: React.FC<TokenXRayProps> = ({
  target,
  isPinned,
  onResetPin,
}) => {
  const [activeTab, setActiveTab] = useState<XRayTab>('token');
  const [hoveredClaim, setHoveredClaim] = useState<ClaimAnnotation | null>(null);

  useEffect(() => {
    setHoveredClaim(null);
  }, [target.id]);

  const hasHttp = Boolean(target.http);
  const hasToken = Boolean(target.token);

  // Fall back gracefully if a node has no token or HTTP tab
  const effectiveTab: XRayTab =
    activeTab === 'token' && !hasToken
      ? hasHttp
        ? 'http'
        : 'summary'
      : activeTab === 'http' && !hasHttp
        ? 'summary'
        : activeTab;

  const annotations = target.token?.claimAnnotations ?? [];
  const annotationMap = new Map<string, ClaimAnnotation>();
  for (const ann of annotations) {
    annotationMap.set(ann.claim, ann);
  }

  const activeClaimInfo =
    hoveredClaim && annotationMap.has(hoveredClaim.claim)
      ? hoveredClaim
      : annotations[0] ?? null;

  return (
    <section className="flex min-h-0 flex-1 flex-col p-3.5">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 text-[11px] font-semibold tracking-wider text-amber-400 uppercase">
              <Eye className="h-3.5 w-3.5" />
              <span>Live Packet &amp; Token X-Ray</span>
            </span>
            {target.rfc && (
              <span className="font-mono-tabular rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                {target.rfc}
              </span>
            )}
          </div>
          <h3 className="mt-0.5 truncate text-sm font-bold text-[var(--text-primary)]">
            {target.title}
          </h3>
          <p className="truncate text-[11px] text-[var(--text-muted)]">
            {target.subtitle}
          </p>
        </div>

        {isPinned && (
          <button
            type="button"
            onClick={onResetPin}
            className="flex shrink-0 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Live Flow</span>
          </button>
        )}
      </div>

      {/* Tabs: Summary | HTTP Request | Token Payload */}
      <div className="mt-3 flex gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-xs">
        <button
          type="button"
          onClick={() => setActiveTab('summary')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition-colors ${
            effectiveTab === 'summary'
              ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-2xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Info className="h-3.5 w-3.5" />
          <span>Summary</span>
        </button>

        <button
          type="button"
          disabled={!hasHttp}
          onClick={() => setActiveTab('http')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition-colors disabled:opacity-35 ${
            effectiveTab === 'http'
              ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-2xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          <span>HTTP Wire</span>
        </button>

        <button
          type="button"
          disabled={!hasToken}
          onClick={() => setActiveTab('token')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition-colors disabled:opacity-35 ${
            effectiveTab === 'token'
              ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-2xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <FileJson className="h-3.5 w-3.5" />
          <span>Token Payload</span>
        </button>
      </div>

      {/* Tab Body */}
      <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-0.5">
        {effectiveTab === 'summary' && (
          <div className="space-y-3 text-xs leading-relaxed">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <div className="text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                What Is Happening
              </div>
              <p className="mt-1 text-[var(--text-primary)]">{target.summary}</p>
            </div>

            <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 p-3">
              <div className="text-[11px] font-semibold tracking-wider text-amber-400 uppercase">
                Why This Matters Architecturally
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">
                {target.whyItMatters}
              </p>
            </div>
          </div>
        )}

        {effectiveTab === 'http' && target.http && (
          <div className="space-y-2.5 text-xs">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 font-mono-tabular">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-cyan-300">
                  {target.http.method}
                </span>
                <span className="truncate text-[var(--text-primary)]">
                  {target.http.url}
                </span>
              </div>

              <div className="mt-2 space-y-1 border-t border-[var(--border-subtle)] pt-2 text-[11px]">
                {Object.entries(target.http.headers).map(([k, v]) => (
                  <div key={k} className="break-all">
                    <span className="text-cyan-400">{k}:</span>{' '}
                    <span className="text-[var(--text-secondary)]">{v}</span>
                  </div>
                ))}
              </div>

              {target.http.body && (
                <pre className="mt-2 overflow-x-auto border-t border-[var(--border-subtle)] pt-2 text-[11px] text-amber-300/90">
                  {typeof target.http.body === 'string'
                    ? target.http.body
                    : JSON.stringify(target.http.body, null, 2)}
                </pre>
              )}
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3 font-mono-tabular">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[var(--text-muted)]">HTTP Response</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-semibold ${
                    target.http.responseStatus.startsWith('2')
                      ? 'bg-emerald-500/18 text-emerald-400'
                      : 'bg-rose-500/18 text-rose-400'
                  }`}
                >
                  {target.http.responseStatus}
                </span>
              </div>
              {target.http.responseBody && (
                <pre className="mt-1.5 overflow-x-auto text-[11px] text-[var(--text-secondary)]">
                  {JSON.stringify(target.http.responseBody, null, 2)}
                </pre>
              )}
            </div>
          </div>
        )}

        {effectiveTab === 'token' && target.token && (
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                {target.token.tokenTypeLabel}
              </span>
              {annotations.length > 0 && (
                <span className="text-[10px] text-[var(--text-muted)]">
                  Hover or click highlighted claims
                </span>
              )}
            </div>

            {/* Raw Wire Token Preview */}
            {target.token.rawToken && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-2 font-mono-tabular text-[10.5px] break-all text-[var(--text-secondary)]">
                {target.token.rawToken.includes('.') ? (
                  (() => {
                    const [h, p, s] = target.token.rawToken.split('.');
                    return (
                      <>
                        <span className="text-rose-400">{h}</span>.
                        <span className="text-cyan-300">{p}</span>.
                        <span className="text-amber-400">{s}</span>
                      </>
                    );
                  })()
                ) : (
                  <span className="text-amber-300">{target.token.rawToken}</span>
                )}
              </div>
            )}

            {/* JWT Header if present */}
            {target.token.header && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-2.5 font-mono-tabular text-[11px]">
                <div className="mb-1 text-[10px] font-semibold tracking-wider text-rose-400 uppercase">
                  JWT Header
                </div>
                {Object.entries(target.token.header).map(([key, val]) => {
                  const ann = annotationMap.get(key);
                  return (
                    <div
                      key={key}
                      onMouseEnter={() => ann && setHoveredClaim(ann)}
                      onClick={() => ann && setHoveredClaim(ann)}
                      className={`rounded px-1.5 py-0.5 ${
                        ann
                          ? 'cursor-pointer hover:bg-[var(--bg-elevated)]'
                          : ''
                      }`}
                    >
                      <span className="text-rose-300">&quot;{key}&quot;</span>:{' '}
                      <span className="text-[var(--text-primary)]">
                        {JSON.stringify(val)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Decoded Claims / Opaque Metadata */}
            {(target.token.payload || target.token.opaquePreview) && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-2.5 font-mono-tabular text-[11px]">
                <div className="mb-1 text-[10px] font-semibold tracking-wider text-cyan-400 uppercase">
                  {target.token.payload
                    ? 'Decoded JWT Claims'
                    : 'Credential Properties'}
                </div>
                {Object.entries(
                  target.token.payload ?? target.token.opaquePreview ?? {}
                ).map(([key, val]) => {
                  const ann = annotationMap.get(key);
                  const isFocused = activeClaimInfo?.claim === key;
                  return (
                    <div
                      key={key}
                      onMouseEnter={() => ann && setHoveredClaim(ann)}
                      onClick={() => ann && setHoveredClaim(ann)}
                      className={`flex flex-wrap items-baseline justify-between gap-2 rounded px-1.5 py-0.5 transition-colors ${
                        ann ? 'cursor-pointer' : ''
                      } ${
                        isFocused
                          ? 'bg-cyan-500/15 ring-1 ring-cyan-500/40'
                          : ann
                            ? 'hover:bg-[var(--bg-elevated)]'
                            : ''
                      }`}
                    >
                      <div>
                        <span
                          className={
                            ann?.highlight === 'danger'
                              ? 'font-semibold text-rose-400'
                              : ann?.highlight === 'good'
                                ? 'font-semibold text-emerald-400'
                                : 'text-cyan-300'
                          }
                        >
                          &quot;{key}&quot;
                        </span>
                        :{' '}
                        <span className="text-[var(--text-primary)]">
                          {JSON.stringify(val)}
                        </span>
                      </div>
                      {ann && (
                        <span className="text-[9.5px] text-[var(--text-muted)]">
                          {ann.label}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Interactive Claim Explanation Box */}
            {activeClaimInfo && (
              <div
                className={`rounded-xl border p-2.5 text-xs ${
                  activeClaimInfo.highlight === 'danger'
                    ? 'border-rose-500/40 bg-rose-500/10'
                    : activeClaimInfo.highlight === 'good'
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-cyan-500/35 bg-cyan-500/8'
                }`}
              >
                <div className="flex items-center gap-1.5 font-mono-tabular text-[11px] font-semibold text-[var(--text-primary)]">
                  <span>{activeClaimInfo.claim}</span>
                  <span className="text-[var(--text-muted)]">—</span>
                  <span className="font-sans text-[var(--text-secondary)]">
                    {activeClaimInfo.label}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {activeClaimInfo.whyItMatters}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
