import type {
  ActorNodeSpec,
  ChapterDefinition,
  EdgeSpec,
  InspectorTargetData,
  PacketSpec,
  ResolvedScene,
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
  'agent/7c19f5a2',
  'agent/4d62a8e3',
];

export const ch7WagAgenticScale: ChapterDefinition<Ch7State> = {
  id: 'ch7-wag',
  number: 7,
  shortTitle: 'WAG & ID-JAG',
  title: 'The Agentic Explosion — Workload Authorization Grant (WAG) & ID-JAG',
  subtitle:
    'Federating trust to the Workload IdP so 1,000 ephemeral AI agents authenticate with zero per-agent registration.',
  track: 'agentic-scale',
  trackLabel: 'Agentic Scale • Federated Workload Identity',
  implemented: true,
  initialState: {
    agentCount: 12,
    wagEnabled: false,
    principalMode: 'wag',
    revokeSingleAgent: false,
  },
  steps: [
    {
      id: 'ch7-step-1',
      title: '1. Classic Static Registration Breaks at Agent Scale',
      explanation:
        'Spin up hundreds of ephemeral AI agents. Classic RFC 7523 requires pre-registering every client_id + public key at the AS—overflowing registries and tempting teams into 1 shared "god-key".',
      architectNote:
        'Drag "Spawn Ephemeral Agents" toward 1,000 in Classic Mode to see the static client registration table overflow.',
    },
    {
      id: 'ch7-step-2',
      title: '2. Enable WAG: Collapse N × M a Second Time',
      explanation:
        'With WAG (draft-carleton-workload-authz-grant), admins register the Workload IdP once (iss + JWKS + tenant). The platform mints 45-second typ: oauth-wag+jwt grants for each ephemeral agent.',
      architectNote:
        'Zero per-agent provisioning: new agents authenticate on first contact via RFC 7523 jwt-bearer + RFC 8707 resource indicators.',
    },
    {
      id: 'ch7-step-3',
      title: '3. Authorize Strictly on (iss, sub) — No Refresh Tokens',
      explanation:
        'The AS evaluates policy strictly on immutable (iss, sub)—never mutable display fields like nickname—and issues short-lived MCP Access Tokens with zero refresh tokens.',
      architectNote:
        'Switch "Principal Mode" below between Autonomous Agent (WAG) and Human-Delegated Agent (ID-JAG via Enterprise SSO & RFC 8693).',
    },
    {
      id: 'ch7-step-4',
      title: '4. Surgical Single-Agent Revocation',
      explanation:
        'Click "Revoke 1 Misbehaving Agent". The AS blocks sub: agent/7f3d9as3 immediately while all other 999 ephemeral agents keep running with zero key rotation.',
      architectNote:
        'With a shared static key, revoking 1 rogue agent kills all 1,000 agents; with WAG, each sub has an independent cryptographic identity.',
    },
  ],
  controls: [
    {
      id: 'agentCount',
      type: 'slider',
      label: 'Spawn Ephemeral Agents (1 → 1,000)',
      min: 1,
      max: 1000,
      step: 1,
    },
    {
      id: 'wagEnabled',
      type: 'toggle',
      label: 'Enable WAG (draft-carleton-workload-authz-grant)',
      activeLabel: 'WAG Federated Trust Active',
      variant: 'accent',
    },
    {
      id: 'principalMode',
      type: 'segmented',
      label: 'Agent Principal Mode (WAG vs. ID-JAG)',
      options: [
        { value: 'wag', label: 'Autonomous (WAG)' },
        { value: 'id-jag', label: 'Human-Delegated (ID-JAG)' },
      ],
    },
    {
      id: 'revokeSingleAgent',
      type: 'toggle',
      label: 'Revoke 1 Misbehaving Agent (7f3d9as3)',
      activeLabel: 'agent/7f3d9as3 Revoked (Click to Restore)',
      variant: 'danger',
    },
  ],
  onStepEnter: (stepIndex, prev) => {
    if (stepIndex === 0) {
      return {
        ...prev,
        agentCount: Math.max(prev.agentCount, 250),
        wagEnabled: false,
        revokeSingleAgent: false,
      };
    }
    if (stepIndex === 1) {
      return {
        ...prev,
        agentCount: Math.max(prev.agentCount, 500),
        wagEnabled: true,
        revokeSingleAgent: false,
      };
    }
    if (stepIndex === 2) {
      return {
        ...prev,
        agentCount: Math.max(prev.agentCount, 500),
        wagEnabled: true,
        revokeSingleAgent: false,
      };
    }
    return {
      ...prev,
      agentCount: 1000,
      wagEnabled: true,
      revokeSingleAgent: true,
    };
  },
  resolveScene: (state): ResolvedScene => {
    const agentCount = Math.max(1, Math.min(1000, Number(state.agentCount) || 12));
    const wagEnabled = Boolean(state.wagEnabled);
    const principalMode = state.principalMode === 'id-jag' ? 'id-jag' : 'wag';
    const revokeSingle = Boolean(state.revokeSingleAgent);

    const isOverflow = !wagEnabled && agentCount > 25;

    // Render up to 10 representative visual agent pills so canvas stays crisp at N=1000
    const visibleAgents = Math.min(agentCount, 10);
    const hiddenAgents = Math.max(0, agentCount - visibleAgents);
    const totalLeftRows = visibleAgents + (hiddenAgents > 0 ? 1 : 0);
    const agentLayout = getVerticalColumnLayout(Math.max(2, totalLeftRows));

    const wagHeader = {
      alg: 'ES256',
      typ: principalMode === 'id-jag' ? 'oauth-id-jag+jwt' : 'oauth-wag+jwt',
      kid: 'widp-es256-2026',
    };

    const wagPayload: Record<string, unknown> =
      principalMode === 'id-jag'
        ? {
            iss: 'https://sso.acme.enterprise',
            sub: 'user:alice@acme.io',
            act: { sub: 'agent/7f3d9as3' },
            aud: 'https://auth.mcp-gateway.io/oauth/token',
            resource: 'https://datadog.mcp.internal',
            client_id: 'agent-platform-prod',
            jti: 'jag_991f02b4e8',
            iat: 1775600000,
            exp: 1775600045,
          }
        : {
            iss: 'https://widp.agentcloud.io',
            sub: 'agent/7f3d9as3',
            aud: 'https://auth.mcp-gateway.io/oauth/token',
            tenant: 'org_acme_prod',
            nickname: 'pr-triage-helper (UNTRUSTED DISPLAY ONLY)',
            jti: 'wag_51c8a93f10',
            iat: 1775600000,
            exp: 1775600045,
          };

    const rawGrantJwt = buildSimulatedJwt(wagHeader, wagPayload, principalMode);

    const wagInspector: InspectorTargetData = {
      id: `ch7-grant-${principalMode}-${wagEnabled}-${revokeSingle}`,
      kind: 'packet',
      rfc:
        principalMode === 'id-jag'
          ? 'ID-JAG + RFC 8693'
          : 'draft-carleton-workload-authz-grant',
      title:
        !wagEnabled && isOverflow
          ? 'Classic Registration Overflow → Shared God-Key Anti-Pattern'
          : revokeSingle
            ? 'Surgical Revocation: sub "agent/7f3d9as3" Blocked (403)'
            : principalMode === 'id-jag'
              ? 'Human-Delegated ID-JAG Grant (oauth-id-jag+jwt)'
              : '45-Second Workload Authorization Grant (oauth-wag+jwt)',
      subtitle: !wagEnabled
        ? `${agentCount} per-agent client_id registrations required at AS`
        : 'Exchanged via RFC 7523 jwt-bearer + RFC 8707 resource • No Refresh Token',
      summary: !wagEnabled
        ? `Without WAG federation, spinning up ${agentCount} ephemeral agents requires ${agentCount} static client registrations in the AS—forcing teams to share one static key across every container.`
        : principalMode === 'id-jag'
          ? 'Enterprise SSO mints an ID-JAG via RFC 8693 Token Exchange proving agent/7f3d9as3 is acting on behalf of logged-in human user:alice@acme.io.'
          : 'Workload IdP signs a 45s oauth-wag+jwt assertion. The AS authorizes strictly on immutable (iss, sub) and issues a scoped MCP token with no refresh_token.',
      whyItMatters:
        'Registers the Workload IdP once (1 JWKS trust link) while preserving unique per-agent cryptographic identity and instant single-agent revocation.',
      http: {
        method: 'POST',
        url: 'https://auth.mcp-gateway.io/oauth/token',
        headers: {
          Host: 'auth.mcp-gateway.io',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${rawGrantJwt.slice(0, 38)}...&resource=https://datadog.mcp.internal`,
        responseStatus:
          !wagEnabled && isOverflow
            ? '429 Client Registry Limit Exceeded'
            : revokeSingle
              ? '403 Forbidden (Principal sub Revoked)'
              : '200 OK (No Refresh Token Issued)',
        responseBody: revokeSingle
          ? {
              error: 'access_denied',
              revoked_principal: '(https://widp.agentcloud.io, agent/7f3d9as3)',
              other_active_agents_impacted: 0,
            }
          : {
              access_token: 'eyJhbGciOiJSUzI1NiIsInR5cCI6ImF0K2p3dCJ9...',
              token_type: 'Bearer',
              expires_in: 900,
              refresh_token: undefined,
              policy_key: '(iss, sub)',
            },
      },
      token: {
        rawToken: rawGrantJwt,
        tokenTypeLabel:
          principalMode === 'id-jag'
            ? 'Identity Assertion JWT Authorization Grant (oauth-id-jag+jwt)'
            : 'Workload Authorization Grant (typ: oauth-wag+jwt)',
        header: wagHeader,
        payload: wagPayload,
        claimAnnotations: [
          {
            claim: 'typ',
            label:
              principalMode === 'id-jag'
                ? 'Explicit oauth-id-jag+jwt Type'
                : 'Explicit oauth-wag+jwt Type',
            whyItMatters:
              'Prevents cross-JWT confusion by explicitly typing the header as a Workload Authorization Grant.',
            highlight: 'good',
          },
          {
            claim: 'sub',
            label: 'Immutable Principal Identifier',
            whyItMatters:
              'Authorization policy MUST bind strictly to (iss, sub)—enabling surgical revocation of 1 agent out of 1,000.',
            highlight: 'good',
          },
          ...(principalMode === 'wag'
            ? [
                {
                  claim: 'nickname',
                  label: 'NEVER Authorize on nickname!',
                  whyItMatters:
                    'Display names/nicknames are mutable metadata; authorizing on nickname allows agent impersonation.',
                  highlight: 'danger' as const,
                },
              ]
            : [
                {
                  claim: 'act',
                  label: 'RFC 8693 Actor Claim (Delegated Agent)',
                  whyItMatters:
                    'Records both the human authority (sub: alice) and the autonomous agent executing the call (act.sub).',
                  highlight: 'good' as const,
                },
              ]),
          {
            claim: 'exp',
            label: '45-Second Ultra-Short Grant TTL',
            whyItMatters:
              'WAG forbids refresh tokens; living agents simply request a fresh 45s WAG from their Workload IdP.',
            highlight: 'good',
          },
        ],
      },
    };

    const comparison = {
      title: 'Classic RFC 7523 vs. Autonomous WAG vs. Human-Delegated ID-JAG',
      columns: [
        {
          key: 'classic',
          label: 'Classic RFC 7523',
          highlight: !wagEnabled,
        },
        {
          key: 'wag',
          label: 'WAG (Autonomous)',
          highlight: wagEnabled && principalMode === 'wag',
        },
        {
          key: 'id-jag',
          label: 'ID-JAG (Human)',
          highlight: wagEnabled && principalMode === 'id-jag',
        },
      ],
      rows: [
        {
          dimension: 'AS Registrations',
          values: {
            classic: `${agentCount} per-agent keys`,
            wag: '1 Workload IdP JWKS',
            'id-jag': '1 Enterprise SSO IdP',
          },
        },
        {
          dimension: 'JWT typ Header',
          values: {
            classic: 'JWT',
            wag: 'oauth-wag+jwt',
            'id-jag': 'oauth-id-jag+jwt',
          },
        },
        {
          dimension: 'Policy Key',
          values: {
            classic: 'Static client_id',
            wag: '(iss, sub) — never nickname',
            'id-jag': 'Human sub + act.sub',
          },
        },
        {
          dimension: 'Refresh Tokens',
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

    // Workload IdP / Enterprise SSO IdP (top-center-left)
    if (wagEnabled) {
      nodes.push({
        id: 'workload-idp',
        role: principalMode === 'id-jag' ? 'human' : 'authority',
        label:
          principalMode === 'id-jag'
            ? 'Enterprise SSO IdP'
            : 'Workload IdP Platform',
        subtitle:
          principalMode === 'id-jag'
            ? 'Mints oauth-id-jag+jwt'
            : 'widp.agentcloud.io',
        x: 475,
        y: 130,
        badge: '1 FEDERATED JWKS',
        status: 'active',
        vault: {
          label: 'IdP ES256 Key',
          locked: true,
          signingActive: true,
        },
        inspector: wagInspector,
      });
    }

    // Left column: Ephemeral AI Agents
    for (let i = 0; i < visibleAgents; i++) {
      const aId = AGENT_IDS[i] ?? `agent/ephem-${i}`;
      const isRevokedTarget = revokeSingle && i === 0;
      nodes.push({
        id: `agent-${i}`,
        role: isRevokedTarget ? 'attacker' : 'agent',
        label: aId,
        x: 155,
        y: agentLayout.ys[i],
        density: totalLeftRows > 5 ? 'micro' : 'compact',
        badge: isRevokedTarget
          ? 'REVOKED'
          : isOverflow
            ? 'GOD-KEY!'
            : wagEnabled
              ? '45s WAG'
              : 'STATIC',
        status: isRevokedTarget || isOverflow ? 'compromised' : 'active',
        inspector: wagInspector,
      });
    }

    if (hiddenAgents > 0) {
      nodes.push({
        id: 'agent-overflow-pill',
        role: 'agent',
        label: `+${hiddenAgents} ephemeral`,
        x: 155,
        y: agentLayout.ys[visibleAgents],
        density: 'micro',
        badge: wagEnabled ? '0 REG' : 'OVERFLOW',
        status: isOverflow ? 'compromised' : 'verified',
        inspector: wagInspector,
      });
    }

    // Center: Authorization Server
    nodes.push({
      id: 'mcp-as',
      role: 'authority',
      label: 'MCP Auth Server',
      subtitle: wagEnabled
        ? 'Policy on (iss, sub)'
        : `${agentCount} static client rows!`,
      x: 505,
      y: wagEnabled ? 355 : 325,
      badge: isOverflow
        ? 'TABLE OVERFLOW!'
        : wagEnabled
          ? 'NO REFRESH TOK'
          : `${agentCount} ROWS`,
      status: isOverflow ? 'compromised' : 'active',
      inspector: wagInspector,
    });

    // Right column: MCP Resource Servers
    const mcpServers = [
      { id: 'mcp-datadog', label: 'Datadog MCP', y: 185 },
      { id: 'mcp-posthog', label: 'PostHog MCP', y: 345 },
      { id: 'mcp-db', label: 'Internal DB MCP', y: 505 },
    ];
    for (const mcp of mcpServers) {
      nodes.push({
        id: mcp.id,
        role: 'resource',
        label: mcp.label,
        subtitle: 'RFC 8707 resource target',
        x: 840,
        y: mcp.y,
        badge: isOverflow ? 'SHARED KEY RISK' : 'SCOPED MCP',
        status: isOverflow ? 'compromised' : 'verified',
        inspector: wagInspector,
      });
    }

    if (wagEnabled) {
      edges.push({
        id: 'widp-trust',
        from: 'workload-idp',
        to: 'mcp-as',
        dashed: true,
        status: 'verified',
        label: '1 Registered Issuer JWKS',
        inspector: wagInspector,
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
            : i <= 1
              ? 'active'
              : 'mesh-bg',
        label:
          i === 0 && revokeSingle
            ? '403 Blocked sub!'
            : i === 0 && wagEnabled
              ? 'jwt-bearer (45s)'
              : undefined,
        inspector: wagInspector,
      });
    }

    for (const mcp of mcpServers) {
      edges.push({
        id: `as-to-${mcp.id}`,
        from: 'mcp-as',
        to: mcp.id,
        status: isOverflow ? 'compromised' : 'verified',
        inspector: wagInspector,
      });
    }

    const packets: PacketSpec[] = [];
    if (revokeSingle) {
      packets.push({
        id: 'pkt-wag-revoked',
        edgeId: 'agent-to-as-0',
        kind: 'jwt_assertion',
        label: 'Revoked sub',
        ttlLabel: '403',
        status: 'blocked',
        inspector: wagInspector,
      });
      if (visibleAgents > 1) {
        packets.push({
          id: 'pkt-wag-healthy',
          edgeId: 'agent-to-as-1',
          kind: 'jwt_assertion',
          label: principalMode === 'id-jag' ? 'ID-JAG' : 'WAG JWT',
          ttlLabel: '45s',
          status: 'verified',
          delay: 0.35,
          inspector: wagInspector,
        });
      }
    } else {
      packets.push({
        id: 'pkt-wag-0',
        edgeId: 'agent-to-as-0',
        kind: isOverflow ? 'static_key' : 'jwt_assertion',
        label: isOverflow
          ? 'Shared God-Key'
          : principalMode === 'id-jag'
            ? 'ID-JAG'
            : 'WAG JWT',
        ttlLabel: isOverflow ? '∞' : '45s',
        ttlProgress: 0.65,
        status: isOverflow ? 'compromised' : 'verified',
        inspector: wagInspector,
      });
    }

    packets.push({
      id: 'pkt-mcp-token',
      edgeId: 'as-to-mcp-datadog',
      kind: 'bearer_token',
      label: 'MCP Token',
      ttlLabel: '15m',
      status: isOverflow ? 'compromised' : 'verified',
      delay: 0.45,
      inspector: wagInspector,
    });

    return {
      nodes,
      edges,
      packets,
      comparison,
      metrics: [
        {
          label: 'Ephemeral Agents',
          value: agentCount.toLocaleString(),
          tone: 'accent',
        },
        {
          label: 'AS Registrations Needed',
          value: wagEnabled ? '1 (Workload IdP)' : agentCount.toLocaleString(),
          tone: wagEnabled ? 'good' : isOverflow ? 'danger' : 'warn',
        },
        {
          label: 'Active Healthy Agents',
          value: revokeSingle
            ? `${(agentCount - 1).toLocaleString()} / ${agentCount.toLocaleString()}`
            : agentCount.toLocaleString(),
          tone: 'good',
        },
      ],
      canvasBanner: isOverflow
        ? {
            text: `CLASSIC REGISTRY OVERFLOW (${agentCount} AGENTS) — ENABLE WAG TO FEDERATE`,
            tone: 'danger',
          }
        : revokeSingle
          ? {
              text: `SURGICAL REVOCATION: 1 SUB BLOCKED • ${(agentCount - 1).toLocaleString()} AGENTS UNINTERRUPTED`,
              tone: 'good',
            }
          : {
              text: `WAG ACTIVE: ${agentCount.toLocaleString()} AGENTS AUTHENTICATED VIA 1 WORKLOAD IDP`,
              tone: 'good',
            },
      defaultInspector: wagInspector,
    };
  },
};
