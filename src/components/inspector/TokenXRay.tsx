import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Eye,
  EyeOff,
  FileJson,
  MessageSquareText,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  ClaimAnnotation,
  InspectorTargetData,
  VerdictTone,
} from '../../lib/sceneTypes';

interface TokenXRayProps {
  target: InspectorTargetData;
  initialTab?: InspectorDepth;
  isPinned: boolean;
  onResetPin: () => void;
}

type InspectorDepth = 'verdict' | 'http' | 'credential';

const VERDICT_STYLES: Record<VerdictTone, string> = {
  allowed: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-400',
  refused: 'border-rose-500/50 bg-rose-500/15 text-rose-400',
  compromised: 'border-rose-500/55 bg-rose-500/18 text-rose-300',
  pending: 'border-amber-500/45 bg-amber-500/15 text-amber-400',
  info: 'border-cyan-500/45 bg-cyan-500/15 text-cyan-400',
};

export const TokenXRay: React.FC<TokenXRayProps> = ({
  target,
  initialTab = 'verdict',
  isPinned,
  onResetPin,
}) => {
  const [activeDepth, setActiveDepth] = useState<InspectorDepth>(initialTab);
  const [hoveredClaim, setHoveredClaim] = useState<ClaimAnnotation | null>(
    null
  );
  const [activeAskIndex, setActiveAskIndex] = useState<number | null>(null);
  const [revealSecret, setRevealSecret] = useState(false);

  useEffect(() => {
    setActiveDepth(initialTab);
  }, [initialTab, target.id]);

  useEffect(() => {
    setHoveredClaim(null);
    setActiveAskIndex(null);
    setRevealSecret(false);
  }, [target.id]);

  const hasHttp = Boolean(target.http);
  const hasCredential = Boolean(target.token);

  const effectiveDepth: InspectorDepth =
    activeDepth === 'credential' && !hasCredential
      ? hasHttp
        ? 'http'
        : 'verdict'
      : activeDepth === 'http' && !hasHttp
        ? 'verdict'
        : activeDepth;

  const annotations = target.token?.claimAnnotations ?? [];
  const annotationMap = new Map<string, ClaimAnnotation>();
  for (const ann of annotations) {
    annotationMap.set(ann.claim, ann);
  }

  const activeClaimInfo =
    hoveredClaim && annotationMap.has(hoveredClaim.claim)
      ? hoveredClaim
      : (annotations[0] ?? null);

  const displayedHeaders =
    !revealSecret && target.http?.maskedHeaders
      ? target.http.maskedHeaders
      : target.http?.headers;

  const displayedRawToken =
    !revealSecret && target.token?.maskedToken
      ? target.token.maskedToken
      : target.token?.rawToken;

  return (
    <section className="flex shrink-0 flex-col p-3.5">
      {/* Consistent Sender -> Receiver + Written Verdict Header at EVERY depth */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {target.senderLabel && target.receiverLabel ? (
              <span className="inline-flex items-center gap-1 rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-primary)]">
                <span>{target.senderLabel}</span>
                <ArrowRight className="h-3 w-3 text-cyan-400" />
                <span>{target.receiverLabel}</span>
              </span>
            ) : (
              <span className="text-[11px] font-semibold tracking-wider text-amber-400 uppercase">
                Inspector
              </span>
            )}

            {target.verdictLabel && (
              <span
                className={`rounded border px-1.5 py-0.5 text-[10.5px] font-semibold ${
                  VERDICT_STYLES[target.verdictTone ?? 'info']
                }`}
              >
                {target.verdictLabel}
              </span>
            )}

            {target.rfc && (
              <span className="font-mono-tabular rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                {target.rfc}
              </span>
            )}
          </div>
          <h3 className="mt-1 truncate text-sm font-bold text-[var(--text-primary)]">
            {target.title}
          </h3>
        </div>

        {isPinned && (
          <button
            type="button"
            onClick={onResetPin}
            className="flex shrink-0 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Current beat</span>
          </button>
        )}
      </div>

      {/* 3-Depth Honest Choice Bar: Verdict -> See HTTP exchange -> Inspect credential */}
      <div
        role="tablist"
        aria-label="Inspection depth"
        className="mt-2.5 flex gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={effectiveDepth === 'verdict'}
          onClick={() => setActiveDepth('verdict')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition-colors ${
            effectiveDepth === 'verdict'
              ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-2xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Verdict</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={effectiveDepth === 'http'}
          disabled={!hasHttp}
          onClick={() => setActiveDepth('http')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition-colors disabled:opacity-35 ${
            effectiveDepth === 'http'
              ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-2xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          <span>See HTTP exchange</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={effectiveDepth === 'credential'}
          disabled={!hasCredential}
          onClick={() => setActiveDepth('credential')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition-colors disabled:opacity-35 ${
            effectiveDepth === 'credential'
              ? 'bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-2xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <FileJson className="h-3.5 w-3.5" />
          <span>Inspect credential</span>
        </button>
      </div>

      {/* Depth Content */}
      <div className="mt-2.5 pr-0.5">
        {effectiveDepth === 'verdict' && (
          <div className="space-y-2.5 text-xs leading-relaxed">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
              <div className="text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                Receiver Decision
              </div>
              <p className="mt-1 font-medium text-[var(--text-primary)]">
                {target.verdictSentence ?? target.summary}
              </p>
              {target.verdictSentence && (
                <p className="mt-1.5 text-[11.5px] text-[var(--text-secondary)]">
                  {target.summary}
                </p>
              )}

              {(hasHttp || hasCredential) && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {hasHttp && (
                    <button
                      type="button"
                      onClick={() => setActiveDepth('http')}
                      className="rounded-md border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/20"
                    >
                      See HTTP exchange →
                    </button>
                  )}
                  {hasCredential && (
                    <button
                      type="button"
                      onClick={() => setActiveDepth('credential')}
                      className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-panel)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      Inspect credential →
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Learner-initiated "Ask about this arrow" */}
            {target.askQuestions && target.askQuestions.length > 0 && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <div className="flex items-center gap-1.5 text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <MessageSquareText className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Ask about this arrow</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {target.askQuestions.map((qa, idx) => {
                    const selected = activeAskIndex === idx;
                    return (
                      <button
                        key={qa.question}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          setActiveAskIndex(selected ? null : idx)
                        }
                        className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                          selected
                            ? 'border-cyan-500/55 bg-cyan-500/18 text-cyan-200'
                            : 'border-[var(--border-strong)] bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {qa.question}
                      </button>
                    );
                  })}
                </div>
                {activeAskIndex !== null &&
                  target.askQuestions[activeAskIndex] && (
                    <div className="mt-2 rounded-lg border border-cyan-500/30 bg-[var(--bg-panel)] p-2.5 text-[11.5px] text-[var(--text-primary)]">
                      {target.askQuestions[activeAskIndex].answer}
                    </div>
                  )}
              </div>
            )}

            <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 p-2.5">
              <div className="text-[10.5px] font-semibold tracking-wider text-amber-400 uppercase">
                Why this matters
              </div>
              <p className="mt-1 text-[11.5px] text-[var(--text-secondary)]">
                {target.whyItMatters}
              </p>
            </div>
          </div>
        )}

        {effectiveDepth === 'http' && target.http && (
          <div className="space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                Example data · Simulated HTTP over TLS
              </span>
              {target.http.maskedHeaders && (
                <button
                  type="button"
                  onClick={() => setRevealSecret((v) => !v)}
                  className="flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {revealSecret ? (
                    <>
                      <EyeOff className="h-3 w-3" />
                      <span>Mask example credential</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3 w-3" />
                      <span>Reveal example credential</span>
                    </>
                  )}
                </button>
              )}
            </div>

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
                {displayedHeaders &&
                  Object.entries(displayedHeaders).map(([k, v]) => (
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
                <span className="text-[var(--text-muted)]">
                  Receiver Response
                </span>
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
              {target.http.responseHeaders && (
                <pre className="mt-1.5 overflow-x-auto text-[11px]">
                  {Object.entries(target.http.responseHeaders).map(([name, value]) => `${name}: ${value}`).join('\n')}
                </pre>
              )}
              {target.http.responseBody && (
                <pre className="mt-1.5 overflow-x-auto text-[11px] text-[var(--text-secondary)]">
                  {JSON.stringify(target.http.responseBody, null, 2)}
                </pre>
              )}
            </div>

            {target.http.transportNote && (
              <p className="text-[11px] text-[var(--text-muted)]">
                {target.http.transportNote}
              </p>
            )}
          </div>
        )}

        {effectiveDepth === 'credential' && target.token && (
          <div className="space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                {target.token.tokenTypeLabel}
              </span>
              <span className="rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                Example data
              </span>
            </div>

            {/* Section A: Inside the Credential (Sent by Caller) */}
            {displayedRawToken && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-2 font-mono-tabular text-[10.5px] break-all text-[var(--text-secondary)]">
                <div className="mb-1 flex items-center justify-between font-sans text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <span>Credential value</span>
                  {target.token.maskedToken && (
                    <button
                      type="button"
                      onClick={() => setRevealSecret((v) => !v)}
                      className="text-cyan-400 hover:underline"
                    >
                      {revealSecret ? 'Mask' : 'Reveal'}
                    </button>
                  )}
                </div>
                {displayedRawToken.includes('.') ? (
                  (() => {
                    const [h, p, s] = displayedRawToken.split('.');
                    return (
                      <>
                        <span className="text-rose-400">{h}</span>.
                        <span className="text-cyan-300">{p}</span>.
                        <span className="text-amber-400">{s}</span>
                      </>
                    );
                  })()
                ) : (
                  <span className="text-amber-300">{displayedRawToken}</span>
                )}
              </div>
            )}

            {target.token.header && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-2.5 font-mono-tabular text-[11px]">
                <div className="mb-1 text-[10px] font-semibold tracking-wider text-rose-400 uppercase">
                  Inside the Credential · Header
                </div>
                {Object.entries(target.token.header).map(([key, val]) => {
                  const ann = annotationMap.get(key);
                  return (
                    <div
                      key={key}
                      onMouseEnter={() => ann && setHoveredClaim(ann)}
                      onClick={() => ann && setHoveredClaim(ann)}
                      className={`rounded px-1.5 py-0.5 ${
                        ann ? 'cursor-pointer hover:bg-[var(--bg-elevated)]' : ''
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

            {(target.token.payload || target.token.opaquePreview) && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-2.5 font-mono-tabular text-[11px]">
                <div className="mb-1 text-[10px] font-semibold tracking-wider text-cyan-400 uppercase">
                  {target.token.payload
                    ? 'Inside the credential · Payload'
                    : 'Credential details'}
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

            {/* Section B: Receiver-Stored Records / Verification Checklist (distinct from credential contents!) */}
            {target.token.verificationChecks &&
              target.token.verificationChecks.length > 0 && (
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                  <div className="mb-1.5 text-[10px] font-semibold tracking-wider text-emerald-400 uppercase">
                    {target.rfc
                      ? `Receiver Verification Checks (${target.rfc})`
                      : 'Receiver Verification Checks'}
                  </div>
                  <div className="space-y-1.5">
                    {target.token.verificationChecks.map((chk) => (
                      <div
                        key={chk.id}
                        className="flex items-start gap-2 text-[11px]"
                      >
                        {chk.status === 'pass' ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        ) : chk.status === 'fail' ? (
                          <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                        ) : (
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--text-muted)]" />
                        )}
                        <div>
                          <span
                            className={`font-semibold ${
                              chk.status === 'fail'
                                ? 'text-rose-300'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {chk.label}:
                          </span>{' '}
                          <span className="text-[var(--text-secondary)]">
                            {chk.detail}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {target.token.receiverRecords && (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 font-mono-tabular text-[11px]">
                <div className="mb-1 font-sans text-[10px] font-semibold tracking-wider text-amber-400 uppercase">
                  {target.token.receiverRecordsLabel ??
                    'Stored by Receiver (Not Inside Credential)'}
                </div>
                {Object.entries(target.token.receiverRecords).map(([k, v]) => (
                  <div key={k} className="py-0.5">
                    <span className="text-amber-300">&quot;{k}&quot;</span>:{' '}
                    <span className="text-[var(--text-primary)]">
                      {JSON.stringify(v)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Claim Annotation Explanation */}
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
