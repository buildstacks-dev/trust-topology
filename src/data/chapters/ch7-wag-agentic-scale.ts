import type {
  ActorNodeSpec,
  ChapterDefinition,
  EdgeSpec,
  InspectorTargetData,
  PacketSpec,
  ResolvedScene,
  StationaryExchangeRow,
  VerificationCheckItem,
} from '../../lib/sceneTypes';
import { getVerticalColumnLayout } from '../../lib/geometry';
import { buildSimulatedJwt } from '../../lib/tokenGenerator';

export interface Ch7State extends Record<string, unknown> {
  agentCount: number;
  wagEnabled: boolean;
  principalMode: 'wag' | 'id-jag';
  revokeSingleAgent: boolean;
}

const AGENT_IDS = [
  'agent/7f3d9as3',
  'agent/4c81e0b2',
  'agent/9a2f77d1',
  'agent/1e5b63c8',
  'agent/8d04f2a9',
  'agent/3b92c6e5',
  'agent/6f18a4d0',
  'agent/2c75e9b4',
  'agent/5a40d8f7',
  'agent/0e83b1c6',
];

export const ch7WagAgenticScale: ChapterDefinition<Ch7State> = {
  id: 'ch7-wag',
  number: 7,
  shortTitle: 'WAG & ID-JAG',
  learnerQuestion: 'Who is this short-lived agent acting for?',
  technicalSubtitle: 'Workload and delegated identity · WAG-02 & ID-JAG-06',
  timelineLabel: 'Internet-Draft · WAG-02 & ID-JAG-06 (2026)',
  timelineSourceUrl:
    'https://datatracker.ietf.org/doc/draft-carleton-workload-authz-grant/',
  timelineSourceLabel: 'WAG draft-02',
  pathGroup: 'advanced',
  title: 'Who is this short-lived agent acting for?',
  subtitle:
    'Federate ephemeral agents to one Workload IdP, distinguish autonomous from human-delegated agents, and revoke one agent without rotating keys.',
  track: 'agentic-scale',
  trackLabel: 'Agentic Scale · Internet-Drafts',
  implemented: true,
  initialState: {
    agentCount: 250,
    wagEnabled: false,
    principalMode: 'wag',
    revokeSingleAgent: false,
  },
  steps: [
    {
      id: 'ch7-beat-1',
      title: 'What happens when a platform spawns 1,000 short-lived agents?',
      explanation:
        'Under a per-agent static registration deployment model, registering each ephemeral agent in the Authorization Server overflows client tables and pushes teams toward one shared key.',
      primaryActionLabel: 'Federate with Workload IdP (WAG draft-02)',
      startStill: true,
      visibleControlIds: [],
      audioSrc: '/audio/ch7-b1.mp3',
      cues: [
        {
          id: 'ch7-b1-c1',
          text: 'Classic machine registration works for dozens of services, but AI platforms spin up hundreds or thousands of short-lived agents.',
          highlightNodes: ['agent-0', 'agent-1', 'agent-2'],
          durationMs: 7000,
        },
        {
          id: 'ch7-b1-c2',
          text: 'Under a per-agent static registration model, the Authorization Server’s client table overflows—tempting teams to share one static god-key across every agent.',
          highlightNodes: ['mcp-as'],
          durationMs: 8000,
        },
      ],
    },
    {
      id: 'ch7-beat-2',
      title: 'Register one Workload IdP instead of 1,000 agents',
      explanation:
        'With WAG (individual draft-carleton-workload-authz-grant-02), you register the Workload IdP once (iss + JWKS). The platform mints 45s typ: oauth-wag+jwt grants exchanged via RFC 7523 §2.1 jwt-bearer—with no refresh tokens.',
      inspectButtonLabel: 'Inspect 45s WAG grant',
      visibleControlIds: [],
      audioSrc: '/audio/ch7-b2.mp3',
      cues: [
        {
          id: 'ch7-b2-c1',
          text: 'The Workload Authorization Grant draft—WAG draft 02—applies the trust collapse a second time.',
          highlightNodes: ['workload-idp'],
          durationMs: 6000,
        },
        {
          id: 'ch7-b2-c2',
          text: 'Instead of registering one thousand agents, you register one Workload Identity Provider once. The platform mints forty-five-second grants exchanged via RFC 7523 jwt-bearer, with no refresh tokens.',
          highlightNodes: ['workload-idp', 'mcp-as'],
          highlightEdges: ['widp-trust', 'agent-to-as-0'],
          durationMs: 11000,
        },
      ],
    },
    {
      id: 'ch7-beat-3',
      title: 'Which identifier should authorize this agent?',
      explanation:
        'Grant claims: iss = widp.agentcloud.io · sub = agent/7f3d9as3 · nickname = "prod-admin"',
      postRevealExplanation:
        'Authorize strictly on immutable (iss, sub)—never on mutable display metadata like nickname.',
      prediction: {
        id: 'ch7-pred-iss-sub',
        prompt: '',
        options: [
          {
            id: 'iss-sub',
            label: 'Use (iss, sub)',
            isCorrect: true,
            feedback:
              '(iss, sub) uniquely and immutably identifies the agent. Nickname is display metadata and must never be trusted for authorization.',
          },
          {
            id: 'nickname',
            label: 'Use nickname ("prod-admin")',
            isCorrect: false,
            feedback:
              'Nickname is a mutable label—authorizing on nickname lets any caller rename itself to impersonate a privileged agent.',
          },
        ],
        skipLabel: 'Skip',
      },
      inspectButtonLabel: 'Inspect grant claims',
      inspectDefaultTab: 'credential',
      tryItButtonLabel: 'Compare WAG vs. ID-JAG',
      tryItPrompt:
        'Switch between an autonomous agent (WAG draft-02) and an agent acting for Alice (OAuth WG ID-JAG draft-06).',
      deferTryItUntilReveal: true,
      visibleControlIds: ['principalMode'],
      audioSrc: '/audio/ch7-b3.mp3',
      revealAudioSrc: '/audio/ch7-b3-reveal.mp3',
      cues: [
        {
          id: 'ch7-b3-c1',
          text: 'Look at the claims in this short-lived agent grant: an issuer URL, an immutable subject ID, and a display nickname set to prod-admin.',
          highlightNodes: ['agent-0'],
          highlightEdges: ['agent-to-as-0'],
          durationMs: 7500,
        },
        {
          id: 'ch7-b3-c2',
          text: 'Which identifier should the Authorization Server use for access policy?',
          highlightNodes: ['mcp-as'],
          durationMs: 4000,
        },
      ],
      revealCues: [
        {
          id: 'ch7-b3-r1',
          text: 'Always authorize on the immutable issuer and subject pair—never on a mutable nickname.',
          highlightNodes: ['mcp-as'],
          durationMs: 5500,
        },
        {
          id: 'ch7-b3-r2',
          text: 'When an agent acts for a logged-in human instead of itself, ID-JAG draft 06 carries both the human subject and the agent actor claim.',
          highlightNodes: ['workload-idp'],
          durationMs: 7500,
        },
      ],
    },
    {
      id: 'ch7-beat-4',
      title: 'What happens when you revoke one misbehaving agent?',
      explanation:
        'Revoking sub: agent/7f3d9as3 makes the Authorization Server refuse its next grant exchange (403) while the other 999 agents continue unaffected. Already-issued access tokens expire quickly because WAG forbids refresh tokens.',
      teachingNote:
        'Two revocation layers: (1) the Authorization Server immediately blocks the next grant exchange; (2) an MCP server only rejects an already-issued token immediately if it checks revocation state, otherwise short TTLs + no refresh tokens bound the remaining window.',
      tryItPrompt:
        'Scale ephemeral agents up to 1,000 and toggle revoking agent/7f3d9as3.',
      inspectButtonLabel: 'Inspect revocation response',
      visibleControlIds: ['revokeSingleAgent', 'agentCount', 'wagEnabled'],
      audioSrc: '/audio/ch7-b4.mp3',
      cues: [
        {
          id: 'ch7-b4-c1',
          text: 'If one agent misbehaves, revoking its subject at the Authorization Server blocks its next grant exchange immediately while the other 999 agents continue unaffected.',
          highlightNodes: ['agent-0', 'mcp-as'],
          highlightEdges: ['agent-to-as-0'],
          durationMs: 9000,
        },
        {
          id: 'ch7-b4-c2',
          text: 'Because WAG issues short-lived tokens with no refresh tokens, any already-issued token also expires quickly.',
          highlightNodes: ['mcp-datadog'],
          durationMs: 6500,
        },
      ],
    },
  ],
  controls: [
    {
      id: 'principalMode',
      type: 'segmented',
      label: 'Agent principal model',
      options: [
        { value: 'wag', label: 'Autonomous (WAG-02)' },
        { value: 'id-jag', label: 'For Alice (ID-JAG-06)' },
      ],
    },
    {
      id: 'revokeSingleAgent',
      type: 'toggle',
      label: 'Revoke agent/7f3d9as3',
      activeLabel: 'agent/7f3d9as3 Revoked (Restore)',
      variant: 'danger',
    },
    {
      id: 'agentCount',
      type: 'slider',
      label: 'Ephemeral agents (1 → 1,000)',
      min: 1,
      max: 1000,
      step: 1,
    },
    {
      id: 'wagEnabled',
      type: 'toggle',
      label: 'Federate via Workload IdP (WAG-02)',
      activeLabel: 'WAG Federation Active (Compare Per-Agent Reg)',
      variant: 'accent',
    },
  ],
  onStepEnter: (stepIndex, prev) => {
    if (stepIndex === 0) {
      return { ...prev, agentCount: 250, wagEnabled: false, revokeSingleAgent: false };
    }
    if (stepIndex === 1 || stepIndex === 2) {
      return { ...prev, agentCount: 500, wagEnabled: true, revokeSingleAgent: false };
    }
    return { ...prev, agentCount: 1000, wagEnabled: true, revokeSingleAgent: true };
  },
  resolveScene: (state, stepIndex, meta): ResolvedScene => {
    const agentCount = Math.max(1, Math.min(1000, Number(state.agentCount) || 250));
    const wagEnabled = stepIndex === 0 ? false : Boolean(state.wagEnabled);
    const principalMode = state.principalMode === 'id-jag' ? 'id-jag' : 'wag';
    const revokeSingle = stepIndex === 3 && Boolean(state.revokeSingleAgent);
    const isStep3 = stepIndex === 2;
    const step3Pending = isStep3 && !meta?.predictionResolved;

    const isOverflow = !wagEnabled && agentCount > 25;

    const visibleAgents = Math.min(agentCount, 10);
    const hiddenAgents = Math.max(0, agentCount - visibleAgents);
    const totalLeftRows = visibleAgents + (hiddenAgents > 0 ? 1 : 0);
    const agentLayout = getVerticalColumnLayout(Math.max(2, totalLeftRows));

    const grantHeader = {
      alg: 'ES256',
      typ: principalMode === 'id-jag' ? 'oauth-id-jag+jwt' : 'oauth-wag+jwt',
      kid: 'widp-es256-2026',
    };
    const grantPayload: Record<string, unknown> =
      principalMode === 'id-jag'
        ? {
            iss: 'https://sso.acme.enterprise',
            sub: 'user:alice@acme.io',
            act: { sub: 'agent/7f3d9as3' },
            aud: 'https://auth.mcp-gateway.io/oauth/token',
            resource: 'https://datadog.mcp.internal',
            jti: 'jag_991f02b4e8',
            iat: 1775600000,
            exp: 1775600045,
          }
        : {
            iss: 'https://widp.agentcloud.io',
            sub: 'agent/7f3d9as3',
            aud: 'https://auth.mcp-gateway.io/oauth/token',
            tenant: 'org_acme_prod',
            nickname: 'prod-admin',
            jti: 'wag_51c8a93f10',
            iat: 1775600000,
            exp: 1775600045,
          };

    const rawGrant = buildSimulatedJwt(grantHeader, grantPayload, principalMode);
    const maskedGrant = `${rawGrant.slice(0, 18)}••••${rawGrant.slice(-10)}`;

    const checks: VerificationCheckItem[] = [
      {
        id: 'c7-typ',
        label: '1. Verify typ header & registered issuer JWKS',
        detail: `Confirmed ${grantHeader.typ} signed by registered issuer.`,
        status: 'pass',
      },
      {
        id: 'c7-sub',
        label: '2. Evaluate policy strictly on immutable (iss, sub)',
        detail: revokeSingle
          ? 'BLOCKED: (https://widp.agentcloud.io, agent/7f3d9as3) is on the revocation list.'
          : 'Matched immutable (iss, sub); ignored mutable nickname field.',
        status: revokeSingle ? 'fail' : 'pass',
      },
      {
        id: 'c7-refresh',
        label: '3. Issue short-lived token with NO refresh token',
        detail: revokeSingle
          ? 'Refused next grant exchange (403); existing short-lived tokens expire without renewal.'
          : 'Issued 15m MCP token (refresh_token omitted).',
        status: revokeSingle ? 'fail' : 'pass',
      },
    ];

    const wagInspector: InspectorTargetData = {
      id: `ch7-${principalMode}-${wagEnabled}-${revokeSingle}-${step3Pending}`,
      kind: 'packet',
      rfc:
        principalMode === 'id-jag'
          ? 'ID-JAG draft-06 (OAuth WG)'
          : 'WAG draft-02 (Individual Draft)',
      title: isOverflow
        ? 'Per-agent static registration overflow'
        : revokeSingle
          ? '403 · Next grant refused for agent/7f3d9as3'
          : principalMode === 'id-jag'
            ? 'Human-delegated ID-JAG grant (oauth-id-jag+jwt)'
            : '45-second WAG grant (oauth-wag+jwt)',
      subtitle:
        'Exchanged via RFC 7523 §2.1 jwt-bearer + RFC 8707 resource · No refresh token',
      senderLabel: 'agent/7f3d9as3',
      receiverLabel: 'MCP Auth Server',
      verdictLabel: isOverflow
        ? 'Registry overflow'
        : step3Pending
          ? 'Awaiting decision'
          : revokeSingle
            ? '403 · Revoked sub'
            : '200 · Scoped MCP token',
      verdictTone: isOverflow
        ? 'compromised'
        : step3Pending
          ? 'pending'
          : revokeSingle
            ? 'refused'
            : 'allowed',
      verdictSentence: isOverflow
        ? `Under a per-agent registration model, ${agentCount} ephemeral agents overflow the AS registration table.`
        : revokeSingle
          ? `403 · MCP Auth Server refused agent/7f3d9as3’s next grant exchange while ${(agentCount - 1).toLocaleString()} other agents keep running.`
          : principalMode === 'id-jag'
            ? 'ID-JAG draft-06 proves agent/7f3d9as3 is acting on behalf of logged-in human user:alice@acme.io.'
            : 'WAG draft-02 authenticates agent/7f3d9as3 via 1 registered Workload IdP, authorizing strictly on immutable (iss, sub).',
      summary:
        'WAG draft-02 is an individual IETF draft (not yet a finalized RFC); ID-JAG is OAuth working-group draft-06.',
      whyItMatters:
        'Registering the Workload IdP once preserves per-agent identity and surgical revocation at 1,000-agent scale.',
      http: {
        method: 'POST',
        url: 'https://auth.mcp-gateway.io/oauth/token',
        headers: {
          Host: 'auth.mcp-gateway.io',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${maskedGrant}&resource=https://datadog.mcp.internal`,
        responseStatus: isOverflow
          ? '429 Registration Limit Exceeded'
          : revokeSingle
            ? '403 Forbidden (principal_revoked)'
            : '200 OK (no refresh_token)',
        transportNote: 'Simulated application-layer HTTP over TLS (example data).',
      },
      token: {
        rawToken: rawGrant,
        maskedToken: maskedGrant,
        isExampleData: true,
        tokenTypeLabel:
          principalMode === 'id-jag'
            ? 'ID-JAG draft-06 Grant (oauth-id-jag+jwt · Example Data)'
            : 'WAG draft-02 Grant (oauth-wag+jwt · Example Data)',
        header: grantHeader,
        payload: grantPayload,
        verificationChecks: !isOverflow && !step3Pending ? checks : undefined,
        claimAnnotations: [
          {
            claim: 'sub',
            label: 'Immutable Principal ID',
            whyItMatters:
              'Bind policy strictly to (iss, sub)—enabling single-agent revocation out of 1,000 agents.',
            highlight: 'good',
          },
          ...(principalMode === 'wag'
            ? [
                {
                  claim: 'nickname',
                  label: 'Mutable Display Label (UNTRUSTED)',
                  whyItMatters:
                    'Never use nickname for authorization decisions.',
                  highlight: 'danger' as const,
                },
              ]
            : [
                {
                  claim: 'act',
                  label: 'Delegated Agent Actor Claim',
                  whyItMatters:
                    'Identifies the agent acting for human sub: user:alice@acme.io.',
                  highlight: 'good' as const,
                },
              ]),
        ],
      },
    };

    const comparison = {
      title: 'Per-Agent RFC 7523 vs. WAG draft-02 vs. ID-JAG draft-06',
      columns: [
        { key: 'classic', label: 'Per-Agent Reg', highlight: !wagEnabled },
        { key: 'wag', label: 'WAG draft-02', highlight: wagEnabled && principalMode === 'wag' },
        { key: 'id-jag', label: 'ID-JAG draft-06', highlight: wagEnabled && principalMode === 'id-jag' },
      ],
      rows: [
        {
          dimension: 'AS Registrations',
          values: {
            classic: `${agentCount} agent keys`,
            wag: '1 Workload IdP',
            'id-jag': '1 Enterprise SSO',
          },
        },
        {
          dimension: 'Acting principal',
          values: {
            classic: 'Static client_id',
            wag: 'Autonomous agent (sub)',
            'id-jag': 'Human sub + agent act',
          },
        },
        {
          dimension: 'Refresh tokens',
          values: {
            classic: 'Optional',
            wag: 'Forbidden (re-mint 45s)',
            'id-jag': 'Short-lived exchange',
          },
        },
      ],
    };

    const nodes: ActorNodeSpec[] = [];
    const edges: EdgeSpec[] = [];

    if (wagEnabled) {
      nodes.push({
        id: 'workload-idp',
        role: principalMode === 'id-jag' ? 'human' : 'authority',
        label:
          principalMode === 'id-jag' ? 'Enterprise SSO IdP' : 'Workload IdP',
        subtitle:
          principalMode === 'id-jag'
            ? 'ID-JAG draft-06 issuer'
            : 'WAG draft-02 issuer',
        x: 495,
        y: 230,
        badge: '1 REGISTERED JWKS',
        status: 'active',
        vault: { label: 'IdP ES256 Key', locked: true, signingActive: true },
        inspector: wagInspector,
      });
    }

    for (let i = 0; i < visibleAgents; i++) {
      const aId = AGENT_IDS[i] ?? `agent/ephem-${i}`;
      const isRevoked = revokeSingle && i === 0;
      nodes.push({
        id: `agent-${i}`,
        role: isRevoked ? 'attacker' : 'agent',
        label: aId,
        x: 155,
        y: agentLayout.ys[i],
        density: totalLeftRows > 5 ? 'micro' : 'compact',
        badge: isRevoked
          ? 'REVOKED'
          : isOverflow
            ? 'GOD-KEY!'
            : wagEnabled
              ? '45s'
              : 'STATIC',
        status: isRevoked || isOverflow ? 'compromised' : 'active',
        inspector: wagInspector,
      });
    }

    if (hiddenAgents > 0) {
      nodes.push({
        id: 'agent-overflow-pill',
        role: 'agent',
        label: `+${hiddenAgents} agents`,
        x: 155,
        y: agentLayout.ys[visibleAgents],
        density: 'micro',
        badge: wagEnabled ? '0 REG' : 'OVERFLOW',
        status: isOverflow ? 'compromised' : 'verified',
      });
    }

    nodes.push({
      id: 'mcp-as',
      role: 'authority',
      label: 'MCP Auth Server',
      subtitle: wagEnabled
        ? 'Policy on (iss, sub)'
        : `${agentCount} static rows!`,
      x: 495,
      y: wagEnabled ? 445 : 340,
      badge: isOverflow
        ? 'TABLE OVERFLOW'
        : step3Pending
          ? 'AWAITING DECISION'
          : 'NO REFRESH TOK',
      status: isOverflow ? 'compromised' : 'active',
      inspector: wagInspector,
    });

    const mcpServers = [
      { id: 'mcp-datadog', label: 'Datadog MCP', y: 170 },
      { id: 'mcp-posthog', label: 'PostHog MCP', y: 345 },
      { id: 'mcp-db', label: 'Internal DB MCP', y: 515 },
    ];
    for (const mcp of mcpServers) {
      nodes.push({
        id: mcp.id,
        role: 'resource',
        label: mcp.label,
        subtitle: 'Trusts AS public JWKS',
        x: 840,
        y: mcp.y,
        badge: isOverflow ? 'SHARED KEY RISK' : 'DIRECT MCP',
        status: isOverflow ? 'compromised' : 'verified',
      });
    }

    if (wagEnabled) {
      edges.push({
        id: 'widp-trust',
        from: 'workload-idp',
        to: 'mcp-as',
        dashed: true,
        status: 'verified',
        label: '1 Trusted Issuer JWKS',
      });
    }

    for (let i = 0; i < visibleAgents; i++) {
      const isRevoked = revokeSingle && i === 0;
      edges.push({
        id: `agent-to-as-${i}`,
        from: `agent-${i}`,
        to: 'mcp-as',
        status: isRevoked
          ? 'blocked'
          : isOverflow
            ? 'compromised'
            : i === 0
              ? 'active'
              : 'mesh-bg',
        label:
          i === 0 && revokeSingle
            ? '403 · Next grant refused'
            : i === 0 && wagEnabled
              ? '1. 45s WAG'
              : undefined,
        inspector: wagInspector,
      });
    }

    // Dashed JWKS verification trust lines only — Auth Server is NOT in the data path!
    for (const mcp of mcpServers) {
      edges.push({
        id: `as-jwks-${mcp.id}`,
        from: 'mcp-as',
        to: mcp.id,
        dashed: true,
        status: isOverflow ? 'compromised' : 'mesh-bg',
        label: mcp.id === 'mcp-posthog' && wagEnabled ? 'AS JWKS trust' : undefined,
      });
    }

    // Direct data-plane call: Agent -> Datadog MCP (bypasses Auth Server!)
    const healthyDataAgentIdx = revokeSingle && visibleAgents > 1 ? 1 : 0;
    const healthyDataAgentId = AGENT_IDS[healthyDataAgentIdx] ?? 'agent/4c81e0b2';
    const dataCallInspector: InspectorTargetData = {
      id: `ch7-direct-mcp-${healthyDataAgentIdx}-${wagEnabled}`,
      kind: 'packet',
      rfc: 'RFC 8707 + RFC 9068',
      title: `Direct MCP tool call (${healthyDataAgentId} → Datadog MCP)`,
      subtitle: 'Auth Server is NOT in the data path — agent calls MCP directly',
      senderLabel: healthyDataAgentId,
      receiverLabel: 'Datadog MCP',
      verdictLabel: '200 · Allowed',
      verdictTone: 'allowed',
      verdictSentence: `200 · Datadog MCP verified the short-lived MCP Access Token using MCP Auth Server’s public JWKS and ran the tool call directly for ${healthyDataAgentId}.`,
      summary:
        'After exchanging its 45s WAG at MCP Auth Server and receiving the 15-minute MCP Access Token back, the agent connects directly to Datadog MCP.',
      whyItMatters:
        'Keeping the Authorization Server out of the data plane prevents bottlenecks while preserving per-agent aud/sub verification at every MCP server.',
      http: {
        method: 'POST',
        url: 'https://datadog.mcp.internal/mcp/tools/query_metrics',
        headers: {
          Host: 'datadog.mcp.internal',
          Authorization: 'Bearer eyJhbGciOiJSUzI1NiIs••••mcp_at',
        },
        responseStatus: '200 OK',
        responseBody: {
          verified_sub: healthyDataAgentId,
          verified_resource: 'https://datadog.mcp.internal',
          routed_through_auth_server: false,
        },
        transportNote: 'Simulated direct Agent → MCP HTTP call over TLS (example data).',
      },
      token: {
        isExampleData: true,
        tokenTypeLabel: '15-Minute MCP Access Token (Issued by MCP Auth Server)',
        opaquePreview: {
          iss: 'https://auth.mcp-gateway.io',
          sub: healthyDataAgentId,
          aud: 'https://datadog.mcp.internal',
          expires_in: '900s (15m, no refresh token)',
        },
        receiverRecordsLabel: 'Stored by Datadog MCP (No Agent Registry)',
        receiverRecords: {
          trusted_issuer: 'https://auth.mcp-gateway.io',
          jwks_uri: 'https://auth.mcp-gateway.io/.well-known/jwks.json',
          expected_audience: 'https://datadog.mcp.internal',
        },
      },
    };

    if (stepIndex > 0) {
      edges.push({
        id: 'agent-direct-mcp',
        from: `agent-${healthyDataAgentIdx}`,
        to: 'mcp-datadog',
        curveOffset: -72,
        status: isOverflow ? 'compromised' : 'verified',
        label: '2. Direct MCP call (15m Bearer)',
        inspector: dataCallInspector,
      });
    }

    const packets: PacketSpec[] = [];
    if (stepIndex > 0) {
      if (revokeSingle) {
        packets.push({
          id: 'pkt-wag-revoked',
          edgeId: 'agent-to-as-0',
          kind: 'jwt_assertion',
          label: '403 Revoked',
          status: 'blocked',
          inspector: wagInspector,
        });
      } else {
        packets.push({
          id: `pkt-wag-0-${principalMode}`,
          edgeId: 'agent-to-as-0',
          kind: 'jwt_assertion',
          label: principalMode === 'id-jag' ? 'ID-JAG' : 'WAG Grant',
          ttlLabel: '45s',
          status: 'verified',
          inspector: wagInspector,
        });
      }
      packets.push({
        id: `pkt-mcp-direct-${healthyDataAgentIdx}`,
        edgeId: 'agent-direct-mcp',
        kind: 'bearer_token',
        label: 'MCP Token',
        ttlLabel: '15m',
        status: isOverflow ? 'compromised' : 'verified',
        delay: 0.45,
        inspector: dataCallInspector,
      });
    }

    const exchanges: StationaryExchangeRow[] = [
      {
        id: `ex-ch7-${principalMode}-${revokeSingle}`,
        edgeId: 'agent-to-as-0',
        sender: 'agent/7f3d9as3',
        receiver: 'MCP Auth Server',
        operation:
          principalMode === 'id-jag'
            ? '1. Exchange ID-JAG → MCP token'
            : '1. Exchange 45s WAG → MCP token',
        verdictLabel: isOverflow
          ? 'Table overflow'
          : step3Pending
            ? 'Awaiting decision'
            : revokeSingle
              ? '403 · Next grant refused'
              : '200 · Token returned',
        verdictTone: isOverflow
          ? 'compromised'
          : step3Pending
            ? 'pending'
            : revokeSingle
              ? 'refused'
              : 'allowed',
        inspector: wagInspector,
      },
      ...(stepIndex > 0
        ? [
            {
              id: `ex-ch7-direct-${healthyDataAgentIdx}`,
              edgeId: 'agent-direct-mcp',
              sender: healthyDataAgentId,
              receiver: 'Datadog MCP',
              operation: '2. Direct MCP call (15m Bearer)',
              verdictLabel: '200 · Direct',
              verdictTone: 'allowed' as const,
              inspector: dataCallInspector,
            },
          ]
        : []),
    ];

    return {
      nodes,
      edges,
      packets,
      exchanges,
      comparison: stepIndex >= 2 ? comparison : undefined,
      tryItOutcome:
        stepIndex === 3
          ? revokeSingle
            ? `1 sub revoked at AS (next grant 403); ${(agentCount - 1).toLocaleString()} other agents continue uninterrupted without rotating keys.`
            : `${agentCount.toLocaleString()} ephemeral agents active via ${wagEnabled ? '1 registered Workload IdP' : `${agentCount} static client rows`}.`
          : undefined,
      metrics: [
        { label: 'Agents', value: agentCount.toLocaleString(), tone: 'accent' },
        {
          label: 'AS Registrations',
          value: wagEnabled ? '1 Workload IdP' : agentCount.toLocaleString(),
          tone: wagEnabled ? 'good' : 'danger',
        },
        {
          label: 'Healthy Agents',
          value: revokeSingle
            ? `${(agentCount - 1).toLocaleString()} / ${agentCount.toLocaleString()}`
            : agentCount.toLocaleString(),
          tone: 'good',
        },
      ],
      focusedMiniScene: {
        title: isStep3 ? 'Policy identifier check' : 'Federated agent identity',
        actors: [
          { label: 'agent/7f3d9as3', role: 'agent', badge: '45s grant' },
          { label: 'MCP Auth', role: 'authority', badge: wagEnabled ? '1 JWKS' : 'Overflow' },
        ],
        arrowLabel:
          principalMode === 'id-jag' ? 'ID-JAG draft-06' : 'WAG draft-02',
        verdictLabel: revokeSingle ? '403 · Revoked' : wagEnabled ? '1 IdP' : 'Overflow',
        verdictTone: revokeSingle ? 'refused' : wagEnabled ? 'allowed' : 'compromised',
      },
      defaultInspector: exchanges[0].inspector,
    };
  },
};
