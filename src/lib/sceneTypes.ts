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

export interface XRayTokenPayload {
  rawToken?: string;
  tokenTypeLabel: string;
  header?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  opaquePreview?: Record<string, unknown>;
  claimAnnotations?: ClaimAnnotation[];
}

export interface XRayHttpPreview {
  method: 'GET' | 'POST' | 'DELETE';
  url: string;
  headers: Record<string, string>;
  body?: string | Record<string, unknown>;
  responseStatus: string;
  responseBody?: Record<string, unknown>;
}

export interface InspectorTargetData {
  id: string;
  kind: 'packet' | 'node' | 'edge' | 'step';
  title: string;
  subtitle: string;
  rfc?: string;
  summary: string;
  whyItMatters: string;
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
  explanation: string; // Strictly < 50 words
  architectNote?: string;
}

export interface ResolvedScene {
  nodes: ActorNodeSpec[];
  edges: EdgeSpec[];
  packets: PacketSpec[];
  metrics: MetricPill[];
  defaultInspector: InspectorTargetData;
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
  resolveScene: (state: TState, stepIndex: number) => ResolvedScene;
}
