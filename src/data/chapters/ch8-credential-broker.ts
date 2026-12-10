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
import {
  buildOpaqueGithubToken,
  buildSimulatedJwt,
} from '../../lib/tokenGenerator';

export interface Ch8State extends Record<string, unknown> {
  brokerMode: 'token-broker' | 'zero-token-mcp';
  promptInjectionActive: boolean;
}

export const ch8CredentialBroker: ChapterDefinition<Ch8State> = {
  id: 'ch8-broker',
  number: 8,
  shortTitle: 'Credential Broker',
  learnerQuestion: 'Which credentials should enter the agent’s workspace?',
  technicalSubtitle: 'Brokered access · WAG draft-02 + GitHub Apps',
  timelineLabel: 'Architecture example · Production Capstone',
  pathGroup: 'advanced',
  title: 'Which credentials should enter the agent’s workspace?',
  subtitle:
    'Bridge 45s WAG draft-02 identity at the front door to narrowed GitHub installation credentials at the back door.',
  track: 'agentic-scale',
  trackLabel: 'Agentic Scale · Architecture Example',
  implemented: true,
  initialState: {
    brokerMode: 'zero-token-mcp',
    promptInjectionActive: false,
  },
  steps: [
    {
      id: 'ch8-beat-1',
      title: 'Keep the GitHub App private key outside the agent workspace',
      explanation:
        'Because the coding agent container is untrusted, keep the GitHub App .pem key inside a Credential Broker and authenticate the agent with a 45-second WAG draft-02 grant.',
      primaryActionLabel: 'Compare Broker Mode A vs. Mode B',
      startStill: true,
      visibleControlIds: [],
      audioSrc: '/audio/ch8-b1.mp3',
      cues: [
        {
          id: 'ch8-b1-c1',
          text: 'Now put every piece together for an autonomous coding agent that needs to modify a GitHub repository.',
          highlightNodes: ['cap-sandbox', 'cap-repo-a'],
          durationMs: 6000,
        },
        {
          id: 'ch8-b1-c2',
          text: 'Treat the agent container as untrusted. Keep the GitHub App private PEM key isolated inside a trusted Credential Broker, and let the agent prove its identity to the broker with a forty-five-second WAG grant.',
          highlightNodes: ['cap-widp', 'cap-broker'],
          highlightEdges: ['cap-1-wag', 'cap-2-present'],
          durationMs: 12000,
        },
      ],
    },
    {
      id: 'ch8-beat-2',
      title: 'Mode A (Scoped Token) vs. Mode B (Zero-Token MCP Proxy)',
      explanation:
        'In Mode A, the Broker returns a 1-hour single-repo GitHub installation token to the sandbox for git push. In Mode B, BOTH the App .pem key AND the GitHub installation token stay inside the Broker—zero GitHub credentials enter the sandbox.',
      tryItPrompt:
        'Switch between Mode A and Mode B to watch which credentials cross into the agent sandbox.',
      inspectButtonLabel: 'Inspect broker boundary',
      visibleControlIds: ['brokerMode'],
      audioSrc: '/audio/ch8-b2.mp3',
      cues: [
        {
          id: 'ch8-b2-c1',
          text: 'The broker offers two execution boundaries. In Mode A, it mints a single-repo GitHub installation token and returns it to the sandbox for git push.',
          highlightNodes: ['cap-broker', 'cap-sandbox'],
          durationMs: 8500,
        },
        {
          id: 'ch8-b2-c2',
          text: 'In Mode B, the zero-token MCP proxy keeps both the App private key and the GitHub installation token inside the broker—zero GitHub credentials ever enter the sandbox.',
          highlightNodes: ['cap-broker', 'cap-repo-a'],
          highlightEdges: ['cap-4-mcp-exec'],
          durationMs: 9500,
        },
      ],
    },
    {
      id: 'ch8-beat-3',
      title: 'Prompt injection hits the sandbox in Mode B. What can the attacker still do?',
      explanation:
        'Mode B (Zero-Token MCP) · Sandbox compromised · App .pem & GitHub installation token stay in Broker',
      postRevealExplanation:
        'Only allowed repo-a broker tools · Neither .pem nor any GitHub installation token is in the sandbox, and repo-b is refused 403—but the compromised agent still holds its 45s WAG identity.',
      prediction: {
        id: 'ch8-pred-mode-b-threat',
        prompt: '',
        options: [
          {
            id: 'steal-all',
            label: 'Steal .pem or modify repo-b',
            isCorrect: false,
            feedback:
              'Neither the App .pem key nor any GitHub installation token ever entered the sandbox, and the broker refuses repo-b with 403.',
          },
          {
            id: 'allowed-repo-a',
            label: 'Call allowed repo-a broker tools only',
            isCorrect: true,
            feedback:
              'Mode B prevents exfiltrating GitHub tokens, while the compromised sandbox can still ask the broker to run allowed repo-a actions—which is why broker policy and branch protection remain essential.',
          },
        ],
        skipLabel: 'Skip',
        revealStatePatch: { brokerMode: 'zero-token-mcp', promptInjectionActive: true },
      },
      inspectButtonLabel: 'Inspect containment checks',
      inspectDefaultTab: 'credential',
      tryItButtonLabel: 'Test Mode A vs. Mode B',
      tryItPrompt:
        'Toggle Mode A vs. Mode B under active prompt injection to compare exfiltratable GitHub credentials.',
      deferTryItUntilReveal: true,
      visibleControlIds: ['brokerMode', 'promptInjectionActive'],
      audioSrc: '/audio/ch8-b3.mp3',
      revealAudioSrc: '/audio/ch8-b3-reveal.mp3',
      cues: [
        {
          id: 'ch8-b3-c1',
          text: 'A prompt injection compromises the builder agent container while running in Mode B, the zero-token MCP proxy.',
          highlightNodes: ['cap-sandbox'],
          durationMs: 6500,
        },
        {
          id: 'ch8-b3-c2',
          text: 'What can the attacker still accomplish from inside the compromised sandbox?',
          highlightNodes: ['cap-broker', 'cap-repo-a', 'cap-repo-b'],
          durationMs: 4500,
        },
      ],
      revealCues: [
        {
          id: 'ch8-b3-r1',
          text: 'Neither the GitHub App private key nor any GitHub installation token is in the sandbox, and repo-b is refused with 403.',
          highlightNodes: ['cap-broker', 'cap-repo-b'],
          highlightEdges: ['cap-attack-repob'],
          durationMs: 7500,
        },
        {
          id: 'ch8-b3-r2',
          text: 'However, the compromised agent still holds its forty-five-second WAG identity, so it can still ask the broker to run allowed actions on repo-a—which is why broker policy and branch protection remain essential.',
          highlightNodes: ['cap-sandbox', 'cap-repo-a'],
          durationMs: 11500,
        },
      ],
    },
    {
      id: 'ch8-beat-4',
      title: 'Test the complete agentic trust boundary',
      explanation:
        'Compare Mode A, Mode B, and prompt injection below to see issuer trust, vaulted keys, short TTLs, narrowed permissions, and zero-token boundaries working together.',
      tryItPrompt:
        'Compare what enters the agent workspace in Mode A versus Mode B when prompt injection strikes.',
      inspectButtonLabel: 'Inspect final boundary',
      visibleControlIds: ['brokerMode', 'promptInjectionActive'],
      audioSrc: '/audio/ch8-b4.mp3',
      cues: [
        {
          id: 'ch8-b4-c1',
          text: 'Test Mode A versus Mode B with prompt injection active to compare what enters the agent workspace and how each boundary contains blast radius.',
          highlightNodes: ['cap-broker', 'cap-sandbox'],
          durationMs: 9000,
        },
      ],
    },
  ],
  controls: [
    {
      id: 'brokerMode',
      type: 'segmented',
      label: 'Broker boundary architecture',
      options: [
        { value: 'token-broker', label: 'Mode A: Scoped ghs_' },
        { value: 'zero-token-mcp', label: 'Mode B: Zero-Token' },
      ],
    },
    {
      id: 'promptInjectionActive',
      type: 'toggle',
      label: 'Trigger prompt injection in sandbox',
      activeLabel: 'Prompt Injection Active (Reset)',
      variant: 'danger',
    },
  ],
  onStepEnter: (stepIndex, prev) => {
    if (stepIndex === 0) {
      return { ...prev, brokerMode: 'zero-token-mcp', promptInjectionActive: false };
    }
    if (stepIndex === 1) {
      return { ...prev, brokerMode: 'token-broker', promptInjectionActive: false };
    }
    if (stepIndex === 2) {
      return { ...prev, brokerMode: 'zero-token-mcp', promptInjectionActive: true };
    }
    return { ...prev, brokerMode: 'zero-token-mcp', promptInjectionActive: true };
  },
  resolveScene: (state, stepIndex, meta): ResolvedScene => {
    const isZeroToken = state.brokerMode === 'zero-token-mcp';
    const injected = Boolean(state.promptInjectionActive);
    const isStep3 = stepIndex === 2;
    const step3Pending = isStep3 && !meta?.predictionResolved;

    const wagHeader = { alg: 'ES256', typ: 'oauth-wag+jwt', kid: 'widp-2026' };
    const wagPayload = {
      iss: 'https://widp.agentcloud.io',
      sub: 'agent/7f3d9as3',
      aud: 'https://broker.acme.internal/token',
      jti: 'wag_capstone_01',
      exp: 1775600045,
    };
    const rawWag = buildSimulatedJwt(wagHeader, wagPayload, 'capstone-wag');
    const maskedWag = `${rawWag.slice(0, 18)}••••${rawWag.slice(-10)}`;

    const downscopedGhs = buildOpaqueGithubToken('repo-a|contents:write,pulls:write');
    const maskedGhs = `${downscopedGhs.slice(0, 10)}••••${downscopedGhs.slice(-4)}`;

    const containmentChecks: VerificationCheckItem[] = [
      {
        id: 'c8-pem',
        label: '1. GitHub App .pem private key',
        detail: 'Isolated inside Credential Broker vault — unreachable from sandbox.',
        status: 'pass',
      },
      {
        id: 'c8-ghs',
        label: '2. GitHub installation token (ghs_)',
        detail: isZeroToken
          ? 'Stays inside Credential Broker — 0 GitHub tokens in sandbox env.'
          : '1-hour token entered sandbox for git push, strictly narrowed to acme/repo-a.',
        status: 'pass',
      },
      {
        id: 'c8-repob',
        label: '3. Attempted access to acme/repo-b',
        detail: 'REFUSED (403) by broker (iss, sub) policy and GitHub downscoping.',
        status: 'fail',
      },
      {
        id: 'c8-residual',
        label: '4. Residual capability inside compromised sandbox',
        detail:
          'Agent still holds its 45s WAG identity, so it can request allowed acme/repo-a actions via the broker—mitigated by branch protection & separate review-agent[bot].',
        status: 'neutral',
      },
    ];

    const capstoneInspector: InspectorTargetData = {
      id: `ch8-${isZeroToken}-${injected}-${step3Pending}`,
      kind: 'packet',
      rfc: 'WAG draft-02 + GitHub Apps',
      title: step3Pending
        ? 'Prompt injection inside Mode B agent sandbox'
        : injected
          ? isZeroToken
            ? 'Contained: 0 GitHub tokens in sandbox · repo-b 403'
            : 'Contained: .pem isolated · repo-b 403'
          : isZeroToken
            ? 'Mode B · Zero-Token MCP Proxy'
            : 'Mode A · Scoped Installation Token Broker',
      subtitle: isZeroToken
        ? 'Both .pem AND ghs_ stay inside Credential Broker'
        : '.pem stays in Broker; single-repo 1h ghs_ enters sandbox',
      senderLabel: injected ? 'Compromised Sandbox' : 'Builder Agent Sandbox',
      receiverLabel: injected ? 'Credential Broker / repo-b' : 'Credential Broker',
      verdictLabel: step3Pending
        ? 'Awaiting decision'
        : injected
          ? 'repo-b 403 · Contained'
          : isZeroToken
            ? '0 GitHub tokens in sandbox'
            : 'Single-repo 1h token',
      verdictTone: step3Pending
        ? 'pending'
        : injected
          ? 'refused'
          : 'allowed',
      verdictSentence: step3Pending
        ? 'Prompt injection compromised the sandbox in Mode B (Zero-Token MCP). Decide what the attacker can still accomplish.'
        : injected
          ? isZeroToken
            ? 'Neither .pem nor ghs_ is in the sandbox, and repo-b is refused 403—the compromised sandbox can only ask the broker to run allowed repo-a tools.'
            : 'The .pem key stays unreachable in the broker and repo-b is refused 403; only the 1-hour repo-a installation token existed inside the sandbox.'
          : isZeroToken
            ? 'Broker verifies 45s WAG draft-02 and executes GitHub API calls on repo-a itself—no GitHub token ever enters the sandbox.'
            : 'Broker verifies 45s WAG draft-02 and returns a 1-hour installation token narrowed strictly to acme/repo-a.',
      summary:
        'Bridges short-lived WAG draft-02 workload identity at the front door to downscoped GitHub App installation credentials at the back door.',
      whyItMatters:
        'Even Zero-Token MCP (Mode B) does not eliminate the need for least-privilege broker policies and PR branch protection, because a compromised agent can still invoke its allowed tools.',
      http: {
        method: 'POST',
        url: injected
          ? 'https://broker.acme.internal/mcp/tools/push_to_repo_b'
          : isZeroToken
            ? 'https://broker.acme.internal/mcp/tools/create_pr'
            : 'https://api.github.com/app/installations/482910/access_tokens',
        headers: {
          Authorization: `Bearer ${isZeroToken ? rawWag : downscopedGhs}`,
        },
        maskedHeaders: {
          Authorization: `Bearer ${isZeroToken ? maskedWag : maskedGhs}`,
        },
        responseStatus: step3Pending
          ? 'Awaiting decision'
          : injected
            ? '403 Forbidden (acme/repo-b not permitted for agent/7f3d9as3)'
            : '200 OK',
        transportNote: 'Simulated application-layer HTTP over TLS (example data).',
      },
      token: {
        rawToken: isZeroToken ? rawWag : downscopedGhs,
        maskedToken: isZeroToken ? maskedWag : maskedGhs,
        isExampleData: true,
        tokenTypeLabel: isZeroToken
          ? 'Sandbox Credential View: 45s WAG draft-02 Only (0 GitHub Tokens)'
          : 'Downscoped 1h GitHub Installation Token (acme/repo-a only)',
        header: isZeroToken ? wagHeader : undefined,
        payload: isZeroToken ? wagPayload : undefined,
        opaquePreview: isZeroToken
          ? undefined
          : {
              allowed_repo: 'acme/repo-a',
              blocked_repo: 'acme/repo-b (403)',
              pem_location: 'Isolated in Credential Broker',
            },
        verificationChecks: !step3Pending ? containmentChecks : undefined,
      },
    };

    const nodes: ActorNodeSpec[] = [
      {
        id: 'cap-widp',
        role: 'authority',
        label: 'Workload IdP',
        subtitle: 'WAG draft-02 issuer',
        x: 160,
        y: 165,
        badge: '45s WAG',
        status: 'active',
        vault: { label: 'IdP ES256 Key', locked: true, signingActive: true },
      },
      {
        id: 'cap-sandbox',
        role: injected ? 'attacker' : 'agent',
        label: 'Builder Agent Sandbox',
        subtitle: injected ? 'Compromised container' : 'Untrusted workspace',
        x: 160,
        y: 455,
        badge: injected
          ? 'PROMPT INJECTED'
          : isZeroToken
            ? '0 GH TOKENS'
            : '1 REPO-A TOK',
        status: injected ? 'compromised' : 'active',
        inspector: capstoneInspector,
      },
      {
        id: 'cap-broker',
        role: 'broker',
        label: 'Credential Broker',
        subtitle: isZeroToken ? 'Zero-Token MCP Proxy' : '(iss, sub) Policy',
        x: 500,
        y: 290,
        badge: 'TRUST BOUNDARY',
        status: 'verified',
        vault: { label: 'GitHub App .pem', locked: true, signingActive: true },
        inspector: capstoneInspector,
      },
      {
        id: 'cap-gh-auth',
        role: 'authority',
        label: 'GitHub Auth API',
        subtitle: 'Install #482910',
        x: 840,
        y: 145,
        badge: '1h INSTALL TOK',
        status: 'active',
      },
      {
        id: 'cap-repo-a',
        role: 'resource',
        label: 'acme/repo-a',
        subtitle: 'Assigned task repo',
        x: 840,
        y: 335,
        badge: 'ALLOWED',
        status: 'verified',
      },
      {
        id: 'cap-repo-b',
        role: 'resource',
        label: 'acme/repo-b',
        subtitle: 'Payments repo',
        x: 840,
        y: 505,
        badge: step3Pending
          ? 'AWAITING DECISION'
          : injected
            ? '403 · REFUSED'
            : 'OUT OF SCOPE',
        status: step3Pending ? 'active' : injected ? 'blocked' : 'muted',
      },
    ];

    const edges: EdgeSpec[] = [
      { id: 'cap-1-wag', from: 'cap-widp', to: 'cap-sandbox', status: 'active', label: '1. 45s WAG' },
      {
        id: 'cap-2-present',
        from: 'cap-sandbox',
        to: 'cap-broker',
        curveOffset: -22,
        status: 'active',
        label: isZeroToken ? '2. MCP + WAG' : '2. Exchange WAG',
        inspector: capstoneInspector,
      },
      {
        id: 'cap-3-gh-mint',
        from: 'cap-broker',
        to: 'cap-gh-auth',
        status: 'active',
        label: '3. App JWT → repo-a',
      },
    ];

    const packets: PacketSpec[] = [];
    if (stepIndex > 0) {
      packets.push({
        id: 'pkt-cap-wag',
        edgeId: 'cap-2-present',
        kind: 'jwt_assertion',
        label: 'WAG (45s)',
        ttlLabel: '45s',
        inspector: capstoneInspector,
      });
    }

    if (isZeroToken) {
      edges.push({
        id: 'cap-4-mcp-exec',
        from: 'cap-broker',
        to: 'cap-repo-a',
        curveOffset: -18,
        status: 'verified',
        label: '4. MCP Proxy',
        inspector: capstoneInspector,
      });
      if (stepIndex > 0) {
        packets.push({
          id: 'pkt-cap-mcp-direct',
          edgeId: 'cap-4-mcp-exec',
          kind: 'bearer_token',
          label: 'ghs_',
          ttlLabel: '1h',
          status: 'verified',
          delay: 0.4,
          inspector: capstoneInspector,
        });
      }
    } else {
      edges.push(
        { id: 'cap-4-return-ghs', from: 'cap-broker', to: 'cap-sandbox', curveOffset: 38, status: 'verified' },
        {
          id: 'cap-5-git-push',
          from: 'cap-sandbox',
          to: 'cap-repo-a',
          curveOffset: 65,
          status: 'verified',
          label: '4. git push (repo-a ghs_)',
          inspector: capstoneInspector,
        }
      );
      if (stepIndex > 0) {
        packets.push({
          id: 'pkt-cap-push',
          edgeId: 'cap-5-git-push',
          kind: 'bearer_token',
          label: 'repo-a ghs_',
          ttlLabel: '1h',
          status: 'verified',
          delay: 0.35,
          inspector: capstoneInspector,
        });
      }
    }

    if (injected) {
      edges.push({
        id: 'cap-attack-repob',
        from: 'cap-sandbox',
        to: 'cap-repo-b',
        status: step3Pending ? 'active' : 'blocked',
        label: step3Pending ? 'Attempted repo-b access' : '403 · Refused',
        inspector: capstoneInspector,
      });
      packets.push({
        id: `pkt-cap-attack-${step3Pending}`,
        edgeId: 'cap-attack-repob',
        kind: 'static_key',
        label: isZeroToken ? '0 GH Tokens' : '403 Refused',
        status: step3Pending ? 'normal' : 'blocked',
        delay: 0.2,
        inspector: capstoneInspector,
      });
    }

    const exchanges: StationaryExchangeRow[] = [
      {
        id: `ex-ch8-${isZeroToken}-${injected}-${step3Pending}`,
        edgeId: injected ? 'cap-attack-repob' : 'cap-2-present',
        sender: injected ? 'Compromised Sandbox' : 'Builder Sandbox',
        receiver: injected ? 'acme/repo-b' : 'Credential Broker',
        operation: injected
          ? 'Lateral move to repo-b'
          : isZeroToken
            ? 'Zero-Token MCP call'
            : 'Scoped ghs_ exchange',
        verdictLabel: step3Pending
          ? 'Awaiting decision'
          : injected
            ? '403 · Contained'
            : isZeroToken
              ? '0 GH tokens'
              : 'repo-a only',
        verdictTone: step3Pending ? 'pending' : injected ? 'refused' : 'allowed',
        inspector: capstoneInspector,
      },
    ];

    return {
      nodes,
      edges,
      packets,
      exchanges,
      tryItOutcome:
        stepIndex === 3 || (isStep3 && !step3Pending)
          ? isZeroToken
            ? 'Mode B active: both .pem and ghs_ stay in the Broker; compromised sandbox holds only its 45s WAG and is restricted to allowed repo-a tools.'
            : 'Mode A active: .pem stays in Broker; sandbox holds a 1-hour ghs_ token narrowed strictly to acme/repo-a (repo-b refused 403).'
          : undefined,
      metrics: [
        { label: '.pem Vault', value: 'Isolated in Broker', tone: 'good' },
        {
          label: 'GitHub Tokens in Sandbox',
          value: isZeroToken ? '0 (Zero-Token MCP)' : '1 (repo-a only)',
          tone: isZeroToken ? 'good' : 'accent',
        },
      ],
      focusedMiniScene: {
        title: isStep3 ? 'Prompt injection boundary' : 'Agentic Credential Broker',
        actors: [
          { label: 'Sandbox', role: injected ? 'attacker' : 'agent', badge: isZeroToken ? '0 GH tok' : '1h ghs_' },
          { label: 'Broker', role: 'broker', badge: '.pem vault' },
          { label: injected ? 'repo-b' : 'repo-a', role: 'resource', badge: injected ? '403' : 'Allowed' },
        ],
        arrowLabel: isZeroToken ? 'Zero-Token MCP boundary' : 'Scoped ghs_ boundary',
        verdictLabel: step3Pending ? 'Awaiting decision' : injected ? '403 · Contained' : 'Scoped',
        verdictTone: step3Pending ? 'pending' : injected ? 'refused' : 'allowed',
      },
      defaultInspector: exchanges[0].inspector,
    };
  },
};
