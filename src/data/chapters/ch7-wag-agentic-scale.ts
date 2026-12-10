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
        'This example team budgets 25 manual registrations. A thousand ephemeral agents would need a thousand entries. What could the issuer verify instead?',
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
          text: 'Our example team can onboard twenty-five clients at a time. What happens when the platform asks for a thousand separate registrations?',
          highlightNodes: ['mcp-as'],
          durationMs: 8000,
        },
      ],
    },
    {
      id: 'ch7-beat-2',
      title: 'Register one Workload IdP instead of 1,000 agents',
      explanation:
        'With WAG (individual draft-carleton-workload-authz-grant-02), you register the Workload IdP once (issuer, trusted keys, and tenant partition). The platform mints 45s typ: oauth-wag+jwt grants exchanged via RFC 7523 §2.1 jwt-bearer—with no refresh tokens.',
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
          text: 'Instead of registering one thousand agents, you register the workload provider, its trusted keys and the tenant it represents. The platform mints forty-five-second grants exchanged via RFC 7523 jwt-bearer, with no refresh tokens.',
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
        'Match the trusted provider registration, including its configured tenant, then the stable subject. Apply policy to that principal.',
      prediction: {
        id: 'ch7-pred-iss-sub',
        prompt: '',
        options: [
          {
            id: 'iss-sub',
            label: 'Use provider registration + subject',
            isCorrect: true,
            feedback:
              'This provider serves several tenants. Match issuer and configured tenant before resolving the subject. Nickname is display metadata and must never be trusted for authorization.',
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
          text: 'First match the registered workload provider and its tenant. Then look up the agent by its stable subject and check its permissions.',
          highlightNodes: ['mcp-as'],
          durationMs: 5500,
        },
        {
          id: 'ch7-b3-r2',
          text: 'When an agent acts for a logged-in human instead of itself, ID-JAG draft 06 names the human subject and the registered client. An optional actor claim can identify the agent.',
          highlightNodes: ['workload-idp'],
          durationMs: 7500,
        },
      ],
    },
    {
      id: 'ch7-beat-4',
      title: 'What happens when you revoke one misbehaving agent?',
      explanation:
        'Disable one agent and the issuer rejects its next exchange. An issued token can still work until its own expiry unless the API checks revocation. This example gives it 45 seconds.',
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
          text: 'An access token already in use keeps its own expiry. Here it lasts forty-five seconds. The workload must present a fresh grant when it needs another token.',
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

    if (!wagEnabled) {
      const registration: InspectorTargetData = {
        id: 'ch7-registration', kind: 'packet', title: 'Provision one client per agent',
        subtitle: 'Example operator registry with a 25-entry budget', senderLabel: 'Provisioner', receiverLabel: 'Client registry',
        verdictLabel: isOverflow ? '409 · Registry full' : '201 · Registered', verdictTone: isOverflow ? 'refused' : 'allowed',
        verdictSentence: isOverflow ? 'The next enrollment exceeds this team’s configured capacity.' : 'The registry records a separate client and public key.',
        summary: 'This administrative endpoint and its capacity are specific to the example platform.',
        whyItMatters: 'Every new agent needs onboarding before it can authenticate.',
        http: { method: 'POST', url: 'https://auth.mcp-gateway.io/admin/clients',
          headers: { Authorization: 'Bearer •••• (provisioner)', 'Content-Type': 'application/json' },
          body: { client_id: 'ephemeral-agent', jwks_uri: 'https://agent.example/keys' },
          responseStatus: isOverflow ? '409 Conflict' : '201 Created',
          responseBody: isOverflow ? { error: 'registration_capacity' } : { client_id: 'ephemeral-agent' } },
      };
      return {
        nodes: [
          { id: 'agent-0', role: 'agent', label: 'Agent provisioner', x: 240, y: 290 },
          { id: 'mcp-as', role: 'authority', label: 'Client registry', subtitle: '25 entries in this example', x: 730, y: 290 },
        ],
        edges: [{ id: 'agent-to-as-0', from: 'agent-0', to: 'mcp-as', status: isOverflow ? 'blocked' : 'verified', label: 'Register client', inspector: registration }],
        packets: [], exchanges: [{ id: 'register', edgeId: 'agent-to-as-0', sender: 'Provisioner', receiver: 'Client registry',
          operation: 'Register individual client', verdictLabel: registration.verdictLabel!, verdictTone: registration.verdictTone!, inspector: registration }],
        metrics: [{ label: 'Registrations needed', value: String(agentCount), tone: 'neutral' }, { label: 'Example capacity', value: '25', tone: 'neutral' }],
        defaultInspector: registration,
      };
    }
    const grantHeader = {
      alg: 'ES256',
      typ: principalMode === 'id-jag' ? 'oauth-id-jag+jwt' : 'oauth-wag+jwt',
      kid: principalMode === 'id-jag' ? 'enterprise-sso-2026' : 'widp-es256-2026',
    };
    const grantPayload: Record<string, unknown> =
      principalMode === 'id-jag'
        ? {
            iss: 'https://sso.acme.enterprise',
            sub: 'user:alice@acme.io',
            client_id: 'agent-client',
            act: { sub: 'agent/7f3d9as3' },
            aud: 'https://auth.mcp-gateway.io',
            resource: 'https://datadog.mcp.internal',
            jti: 'jag_991f02b4e8',
            iat: 1775600000,
            exp: 1775600045,
          }
        : {
            iss: 'https://widp.agentcloud.io',
            sub: 'agent/7f3d9as3',
            aud: 'https://auth.mcp-gateway.io',
            tenant: 'org_acme_prod',
            nickname: 'prod-admin',
            jti: 'wag_51c8a93f10',
            iat: 1775600000,
            exp: 1775600045,
          };

    const rawGrant = buildSimulatedJwt(grantHeader, grantPayload, principalMode);
    const maskedGrant = `${rawGrant.slice(0, 18)}••••${rawGrant.slice(-10)}`;

    // Direct data-plane call: Agent -> Datadog MCP (bypasses Auth Server!)
    const healthyDataAgentIdx = revokeSingle && visibleAgents > 1 ? 1 : 0;
    const healthyDataAgentId = AGENT_IDS[healthyDataAgentIdx] ?? 'agent/4c81e0b2';
    const hasHealthyAgent = !revokeSingle || visibleAgents > 1;
    const resourceSubject = principalMode === 'id-jag' ? 'user:alice@acme.io' : healthyDataAgentId;
    const accessHeader = { alg: 'RS256', typ: 'JWT', kid: 'mcp-as-01' };
    const accessPayload = {
      iss: 'https://auth.mcp-gateway.io', sub: resourceSubject, aud: 'https://datadog.mcp.internal',
      ...(principalMode === 'id-jag' ? { client_id: 'agent-client', act: { sub: healthyDataAgentId } } : {}),
      scope: 'metrics:read', jti: `mcp-access-${healthyDataAgentIdx}`, iat: 1775600000, exp: 1775600045,
    };
    const accessToken = buildSimulatedJwt(accessHeader, accessPayload, 'mcp-access');
    const maskedAccess = `${accessToken.slice(0, 16)}••••${accessToken.slice(-8)}`;
    const checks: VerificationCheckItem[] = [
      {
        id: 'c7-typ',
        label: '1. Verify typ header & registered issuer JWKS',
        detail: `Confirmed ${grantHeader.typ} signed by registered issuer.`,
        status: 'pass',
      },
      {
        id: 'c7-sub',
        label: principalMode === 'wag' ? '2. Match registered provider, tenant and subject' : '2. Match enterprise issuer, Alice, authenticated client and delegated actor',
        detail: revokeSingle
          ? (principalMode === 'wag' ? 'Disabled agent subject in the org_acme_prod provider registration.' : 'Agent actor disabled for this registered client. Alice’s identity remains active.')
          : (principalMode === 'wag' ? 'Trusted issuer and partition tenant=org_acme_prod matched. Subject identifies this agent.' : 'Enterprise SSO named Alice as subject, agent-client as client and this agent as actor.'),
        status: revokeSingle ? 'fail' : 'pass',
      },
      {
        id: 'c7-refresh',
        label: '3. Issue short-lived token with NO refresh token',
        detail: revokeSingle
          ? 'Refused next grant exchange (400); existing short-lived tokens expire without renewal.'
          : 'Issued 45s MCP token (refresh_token omitted).',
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
      title: revokeSingle
          ? '400 · Next grant refused for agent/7f3d9as3'
          : principalMode === 'id-jag'
            ? 'Human-delegated ID-JAG grant (oauth-id-jag+jwt)'
            : '45-second WAG grant (oauth-wag+jwt)',
      subtitle:
        'Exchanged via RFC 7523 §2.1 jwt-bearer + RFC 8707 resource · No refresh token',
      senderLabel: 'agent/7f3d9as3',
      receiverLabel: 'MCP Auth Server',
      verdictLabel: step3Pending
          ? 'Awaiting decision'
          : revokeSingle
            ? '400 · Revoked sub'
            : '200 · Scoped MCP token',
      verdictTone: step3Pending
          ? 'pending'
          : revokeSingle
            ? 'refused'
            : 'allowed',
      verdictSentence: revokeSingle
          ? `400 · MCP Auth Server refused agent/7f3d9as3’s next grant exchange while ${(agentCount - 1).toLocaleString()} other agents keep running.`
          : principalMode === 'id-jag'
            ? 'ID-JAG draft-06 proves agent/7f3d9as3 is acting on behalf of logged-in human user:alice@acme.io.'
            : 'WAG draft-02 authenticates agent/7f3d9as3 via 1 registered Workload IdP, matching its trusted provider registration, tenant and subject.',
      summary:
        'WAG draft-02 is an individual IETF draft (not yet a finalized RFC); ID-JAG is OAuth working-group draft-06.',
      whyItMatters:
        'Registering the Workload IdP once preserves per-agent identity and surgical revocation at 1,000-agent scale.',
      http: {
        method: 'POST',
        url: 'https://auth.mcp-gateway.io/oauth/token',
        headers: {
          Host: 'auth.mcp-gateway.io',
          ...(principalMode === 'id-jag' ? { Authorization: 'Basic •••• (agent-client)' } : {}),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${maskedGrant}&resource=https://datadog.mcp.internal`,
        responseStatus: step3Pending ? 'Awaiting decision' : revokeSingle
            ? '400 Bad Request'
            : '200 OK',
        responseBody: step3Pending ? undefined : revokeSingle ? { error: 'invalid_grant' } : { access_token: maskedAccess, token_type: 'Bearer', expires_in: 45 },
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
        verificationChecks: !step3Pending ? checks : undefined,
        claimAnnotations: [
          {
            claim: 'sub',
            label: 'Immutable Principal ID',
            whyItMatters:
              'Interpret sub within the trusted issuer context. In the delegated example it names Alice.',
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
                  label: 'Optional delegated actor',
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
        { key: 'classic', label: 'Per-Agent Reg', highlight: false },
        { key: 'wag', label: 'WAG draft-02', highlight: principalMode === 'wag' },
        { key: 'id-jag', label: 'ID-JAG draft-06', highlight: principalMode === 'id-jag' },
      ],
      rows: [
        {
          dimension: 'AS Registrations',
          values: {
            classic: `${agentCount} agent keys`,
            wag: '1 Workload IdP',
            'id-jag': 'Enterprise SSO + registered client',
          },
        },
        {
          dimension: 'Acting principal',
          values: {
            classic: 'Static client_id',
            wag: 'Autonomous agent (sub)',
            'id-jag': 'Human sub + client_id (act optional)',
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
          : '45s',
        status: isRevoked ? 'compromised' : 'active',
        inspector: i === 0 ? wagInspector : undefined,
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
        badge: 'FEDERATED',
        status: 'verified',
      });
    }

    nodes.push({
      id: 'mcp-as',
      role: 'authority',
      label: 'MCP Auth Server',
      subtitle: principalMode === 'wag' ? 'Provider, tenant & subject' : 'Client, user & actor',
      x: 495,
      y: 445,
      badge: step3Pending
          ? 'AWAITING DECISION'
          : 'NO REFRESH TOK',
      status: 'active',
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
        badge: 'DIRECT MCP',
        status: 'verified',
      });
    }

    edges.push({
      id: 'widp-trust',
      from: 'workload-idp',
      to: 'mcp-as',
      dashed: true,
      status: 'verified',
      label: '1 Trusted Issuer JWKS',
    });

    for (let i = 0; i < visibleAgents; i++) {
      const isRevoked = revokeSingle && i === 0;
      edges.push({
        id: `agent-to-as-${i}`,
        from: `agent-${i}`,
        to: 'mcp-as',
        status: isRevoked
          ? 'blocked'
          : i === 0
              ? 'active'
              : 'mesh-bg',
        label:
          i === 0 && revokeSingle
            ? '400 · Next grant refused'
            : i === 0
              ? (principalMode === 'id-jag' ? 'Redeem ID-JAG' : 'Redeem WAG')
              : undefined,
        inspector: i === 0 ? wagInspector : undefined,
      });
    }

    // Dashed JWKS verification trust lines only — Auth Server is NOT in the data path!
    for (const mcp of mcpServers) {
      edges.push({
        id: `as-jwks-${mcp.id}`,
        from: 'mcp-as',
        to: mcp.id,
        dashed: true,
        status: 'mesh-bg',
        label: mcp.id === 'mcp-posthog' ? 'AS JWKS trust' : undefined,
      });
    }

    const dataCallInspector: InspectorTargetData = {
      id: `ch7-direct-mcp-${healthyDataAgentIdx}-${wagEnabled}`,
      kind: 'packet',
      rfc: 'RFC 8707 · example MCP access-token format',
      title: `Direct MCP tool call (${healthyDataAgentId} → Datadog MCP)`,
      subtitle: 'Auth Server is NOT in the data path — agent calls MCP directly',
      senderLabel: healthyDataAgentId,
      receiverLabel: 'Datadog MCP',
      verdictLabel: '200 · Allowed',
      verdictTone: 'allowed',
      verdictSentence: `200 · Datadog MCP verified the short-lived MCP Access Token using MCP Auth Server’s public JWKS and ran the tool call directly for ${healthyDataAgentId}.`,
      summary:
        'After exchanging its grant at MCP Auth Server and receiving the 45-second MCP access token, the agent connects directly to Datadog MCP.',
      whyItMatters:
        'Keeping the Authorization Server out of the data plane prevents bottlenecks while preserving per-agent aud/sub verification at every MCP server.',
      http: {
        method: 'POST',
        url: 'https://datadog.mcp.internal/mcp',
        headers: {
          Host: 'datadog.mcp.internal',
          Accept: 'application/json, text/event-stream', 'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        maskedHeaders: { Host: 'datadog.mcp.internal', Accept: 'application/json, text/event-stream', 'Content-Type': 'application/json', Authorization: `Bearer ${maskedAccess}` },
        body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'query_metrics', arguments: {} } },
        responseStatus: '200 OK',
        responseBody: { jsonrpc: '2.0', id: 1, result: { content: [{ type: 'text', text: 'Requests: 42' }] } },
        transportNote: 'Simulated direct Agent → MCP HTTP call over TLS (example data).',
      },
      token: {
        isExampleData: true,
        tokenTypeLabel: '45-Second MCP Access Token (Issued by MCP Auth Server)',
        rawToken: accessToken, maskedToken: maskedAccess, header: accessHeader, payload: accessPayload,
        receiverRecordsLabel: 'Stored by Datadog MCP (No Agent Registry)',
        receiverRecords: {
          trusted_issuer: 'https://auth.mcp-gateway.io',
          jwks_uri: 'https://auth.mcp-gateway.io/.well-known/jwks.json',
          expected_audience: 'https://datadog.mcp.internal',
        },
      },
    };

    if (stepIndex > 0 && hasHealthyAgent) {
      edges.push({
        id: 'agent-direct-mcp',
        from: `agent-${healthyDataAgentIdx}`,
        to: 'mcp-datadog',
        curveOffset: -72,
        status: 'verified',
        label: '2. Direct MCP call (45s Bearer)',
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
          label: '400 Revoked',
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
      if (hasHealthyAgent) packets.push({
        id: `pkt-mcp-direct-${healthyDataAgentIdx}`,
        edgeId: 'agent-direct-mcp',
        kind: 'bearer_token',
        label: 'MCP Token',
        ttlLabel: '45s',
        status: 'verified',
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
        verdictLabel: step3Pending
            ? 'Awaiting decision'
            : revokeSingle
              ? '400 · Next grant refused'
              : '200 · Token returned',
        verdictTone: step3Pending
            ? 'pending'
            : revokeSingle
              ? 'refused'
              : 'allowed',
        inspector: wagInspector,
      },
      ...(stepIndex > 0 && hasHealthyAgent
        ? [
            {
              id: `ex-ch7-direct-${healthyDataAgentIdx}`,
              edgeId: 'agent-direct-mcp',
              sender: healthyDataAgentId,
              receiver: 'Datadog MCP',
              operation: '2. Direct MCP call (45s Bearer)',
              verdictLabel: '200 · Direct',
              verdictTone: 'allowed' as const,
              inspector: dataCallInspector,
            },
          ]
        : []),
    ];

    if (principalMode === 'id-jag') {
      const request: InspectorTargetData = {
        id: 'ch7-obtain-id-jag', kind: 'packet', title: 'Obtain the delegated grant',
        subtitle: 'First exchange at the enterprise IdP', senderLabel: 'agent-client', receiverLabel: 'Enterprise SSO',
        verdictLabel: '200 · ID-JAG issued', verdictTone: 'allowed',
        summary: 'Enterprise SSO authenticates the client and validates Alice’s identity assertion before issuing the grant.',
        whyItMatters: 'The client next presents this grant to the resource authorization server.',
        http: { method: 'POST', url: 'https://sso.acme.enterprise/token',
          headers: { Authorization: 'Basic •••• (agent-client)', 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange',
            requested_token_type: 'urn:ietf:params:oauth:token-type:id-jag', audience: 'https://auth.mcp-gateway.io',
            resource: 'https://datadog.mcp.internal', subject_token: '…alice_id_token', subject_token_type: 'urn:ietf:params:oauth:token-type:id_token' }).toString(),
          responseStatus: '200 OK', responseBody: { access_token: maskedGrant, issued_token_type: 'urn:ietf:params:oauth:token-type:id-jag', token_type: 'N_A' } },
      };
      edges.push({ id: 'agent-idp', from: 'agent-0', to: 'workload-idp', status: 'active', label: 'Obtain ID-JAG', inspector: request });
      exchanges.unshift({ id: 'obtain-id-jag', edgeId: 'agent-idp', sender: 'agent-client', receiver: 'Enterprise SSO',
        operation: 'Obtain delegated grant', verdictLabel: '200 · ID-JAG', verdictTone: 'allowed', inspector: request });
    }

    return {
      nodes,
      edges,
      packets,
      exchanges,
      comparison: stepIndex >= 2 ? comparison : undefined,
      tryItOutcome:
        stepIndex === 3
          ? revokeSingle
            ? `1 sub revoked at AS (next grant 400); ${(agentCount - 1).toLocaleString()} other agents continue uninterrupted without rotating keys.`
            : `${agentCount.toLocaleString()} agents active with federated credentials.`
          : undefined,
      metrics: [
        { label: 'Agents', value: agentCount.toLocaleString(), tone: 'accent' },
        {
          label: 'AS Registrations',
          value: principalMode === 'id-jag' ? 'IdP + client' : '1 Workload IdP',
          tone: 'good',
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
          { label: 'MCP Auth', role: 'authority', badge: 'Trusted issuer' },
        ],
        arrowLabel:
          principalMode === 'id-jag' ? 'ID-JAG draft-06' : 'WAG draft-02',
        verdictLabel: revokeSingle ? '400 · Revoked' : 'Federated',
        verdictTone: revokeSingle ? 'refused' : 'allowed',
      },
      defaultInspector: wagInspector,
    };
  },
};
