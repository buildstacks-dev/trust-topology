export type TrackId =
  | 'foundations'
  | 'human-identity'
  | 'machine-identity'
  | 'security-hardening'
  | 'agentic-scale';

export type ActorRole =
  | 'human'
  | 'client'
  | 'agent'
  | 'authority'
  | 'resource'
  | 'broker'
  | 'attacker';

export type CredentialKind =
  | 'static_key'
  | 'jwt_assertion'
  | 'bearer_token'
  | 'id_token'
  | 'dpop_token'
  | 'auth_code'
  | 'http_request';

export type NodeDensity = 'standard' | 'compact' | 'micro';

export type VerdictTone = 'allowed' | 'refused' | 'compromised' | 'pending' | 'info';

export interface VaultSpec {
  label: string;
  locked: boolean;
  signingActive?: boolean;
}

export interface ClaimAnnotation {
  claim: string;
  label: string;
  whyItMatters: string;
  highlight?: 'good' | 'warn' | 'danger';
}

export interface VerificationCheckItem {
  id: string;
  label: string;
  detail: string;
  status: 'pass' | 'fail' | 'neutral';
}

export interface AskArrowQA {
  question: string;
  answer: string;
  highlightField?: string;
}

export interface XRayTokenPayload {
  rawToken?: string;
  maskedToken?: string;
  tokenTypeLabel: string;
  isExampleData?: boolean;
  header?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  opaquePreview?: Record<string, unknown>;
  receiverRecords?: Record<string, unknown>;
  receiverRecordsLabel?: string;
  verificationChecks?: VerificationCheckItem[];
  claimAnnotations?: ClaimAnnotation[];
}

export interface XRayHttpPreview {
  method: 'GET' | 'POST' | 'DELETE';
  url: string;
  headers: Record<string, string>;
  maskedHeaders?: Record<string, string>;
  body?: string | Record<string, unknown>;
  responseStatus: string;
  responseHeaders?: Record<string, string>;
  responseBody?: Record<string, unknown>;
  transportNote?: string;
}

export interface InspectorTargetData {
  id: string;
  kind: 'packet' | 'node' | 'edge' | 'step';
  title: string;
  subtitle: string;
  senderLabel?: string;
  receiverLabel?: string;
  verdictLabel?: string;
  verdictTone?: VerdictTone;
  verdictSentence?: string;
  rfc?: string;
  summary: string;
  whyItMatters: string;
  askQuestions?: AskArrowQA[];
  http?: XRayHttpPreview;
  token?: XRayTokenPayload;
}

export interface ActorNodeSpec {
  id: string;
  role: ActorRole;
  label: string;
  subtitle?: string;
  x: number; // Normalized 0..1000
  y: number; // Normalized 0..640
  density?: NodeDensity;
  badge?: string;
  status?: 'normal' | 'active' | 'verified' | 'compromised' | 'blocked' | 'muted';
  vault?: VaultSpec;
  inspector?: InspectorTargetData;
}

export interface EdgeSpec {
  id: string;
  from: string;
  to: string;
  fromPort?: 'left' | 'right' | 'top' | 'bottom';
  toPort?: 'left' | 'right' | 'top' | 'bottom';
  curveOffset?: number;
  label?: string;
  status?: 'idle' | 'active' | 'verified' | 'compromised' | 'blocked' | 'mesh-bg';
  dashed?: boolean;
  hideArrow?: boolean;
  inspector?: InspectorTargetData;
}

export interface PacketSpec {
  id: string;
  edgeId: string;
  kind: CredentialKind;
  label: string;
  ttlLabel?: string;
  ttlProgress?: number; // 0..1 countdown ring fill
  status?: 'normal' | 'verified' | 'compromised' | 'blocked';
  delay?: number; // 0..1 phase offset along curve
  speedMultiplier?: number;
  inspector: InspectorTargetData;
}

export interface StationaryExchangeRow {
  id: string;
  edgeId?: string;
  sender: string;
  receiver: string;
  operation: string;
  verdictLabel: string;
  verdictTone: VerdictTone;
  inspector: InspectorTargetData;
}

export interface NarrationCue {
  id: string;
  text: string; // Shown in opt-in transcript
  startSec?: number; // Exact timestamp in pre-produced audio take
  endSec?: number;
  highlightNodes?: string[];
  highlightEdges?: string[];
  durationMs: number;
}

export interface PredictionOption {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface PredictionSpec {
  id: string;
  prompt: string;
  options: PredictionOption[];
  skipLabel?: string;
  revealStatePatch?: Record<string, unknown>;
}

export interface InlineQuickCheck {
  question: string;
  yesIsCorrect: boolean;
  explanation: string;
}

export interface ExperimentControlSpec {
  id: string;
  type: 'slider' | 'toggle' | 'button' | 'segmented' | 'checkbox-group';
  label: string;
  description?: string;
  min?: number;
  max?: number;
  step?: number;
  variant?: 'default' | 'danger' | 'accent';
  activeLabel?: string;
  options?: { value: string; label: string }[];
}

export interface ComparisonMatrixSpec {
  title: string;
  columns: { key: string; label: string; highlight?: boolean }[];
  rows: {
    dimension: string;
    values: Record<string, string>;
  }[];
}

export interface MetricPill {
  label: string;
  value: string;
  subvalue?: string;
  tone?: 'neutral' | 'good' | 'warn' | 'danger' | 'accent';
}

export interface StepSpec {
  id: string;
  title: string;
  explanation: string;
  postRevealExplanation?: string; // Single crisp verdict line shown AFTER prediction is answered
  primaryActionLabel?: string; // e.g., "Show the request" or "Introduce Authorization Server"
  teachingNote?: string;
  quickCheck?: InlineQuickCheck;
  architectNote?: string; // Collapsible "Go deeper" operational detail
  startStill?: boolean;
  prediction?: PredictionSpec;
  audioSrc?: string; // Pre-produced continuous take (e.g., "/audio/ch1-b1.mp3")
  revealAudioSrc?: string; // Pre-produced reveal take played after prediction choice
  cues?: NarrationCue[];
  revealCues?: NarrationCue[];
  tryItPrompt?: string;
  tryItButtonLabel?: string; // e.g., "Try another token" or "Try scaling"
  inspectButtonLabel?: string; // e.g., "Inspect exchange" or "Inspect the checks"
  inspectDefaultTab?: 'verdict' | 'http' | 'credential';
  visibleControlIds?: string[];
  deferTryItUntilReveal?: boolean; // Hide Try It controls until prediction is answered
}

export interface FocusedMiniSceneSpec {
  title: string;
  actors: {
    label: string;
    role: ActorRole;
    badge?: string;
    tone?: VerdictTone;
  }[];
  arrowLabel: string;
  verdictLabel: string;
  verdictTone: VerdictTone;
}

export interface ResolvedScene {
  nodes: ActorNodeSpec[];
  edges: EdgeSpec[];
  packets: PacketSpec[];
  metrics: MetricPill[];
  defaultInspector: InspectorTargetData;
  exchanges?: StationaryExchangeRow[];
  tryItOutcome?: string;
  focusedMiniScene?: FocusedMiniSceneSpec;
  comparison?: ComparisonMatrixSpec;
  canvasBanner?: {
    text: string;
    tone: 'neutral' | 'good' | 'warn' | 'danger';
  };
}

export interface ChapterDefinition<
  TState extends Record<string, unknown> = Record<string, unknown>
> {
  id: string;
  number: number;
  shortTitle: string;
  learnerQuestion?: string; // Primary question title in v2 Chapters menu & heading
  technicalSubtitle?: string; // Searchable technical subtitle
  timelineLabel?: string; // e.g., "Pattern · still in use" or "Historical example · Kerberos at MIT, 1988"
  timelineSourceUrl?: string;
  timelineSourceLabel?: string;
  pathGroup?: 'foundations' | 'core' | 'applied' | 'advanced';
  v2Pilot?: boolean;
  title: string;
  subtitle: string;
  track: TrackId;
  trackLabel: string;
  implemented: boolean;
  initialState: TState;
  steps: StepSpec[];
  controls: ExperimentControlSpec[];
  onStepEnter?: (stepIndex: number, prevState: TState) => TState;
  onControlAction?: (controlId: string, value: unknown, prevState: TState) => TState;
  resolveScene: (
    state: TState,
    stepIndex: number,
    meta?: { predictionResolved?: boolean }
  ) => ResolvedScene;
}
