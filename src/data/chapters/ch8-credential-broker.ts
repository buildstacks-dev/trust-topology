import type {
  ActorNodeSpec,
  ChapterDefinition,
  EdgeSpec,
  InspectorTargetData,
  PacketSpec,
  ResolvedScene,
  StationaryExchangeRow,
} from '../../lib/sceneTypes';
import {
  buildSimulatedJwt,
} from '../../lib/tokenGenerator';

import { githubInstallation } from '../../lib/githubInstallation';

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
        'In Mode A, the Broker returns a 1-hour single-repo GitHub installation token to the sandbox for its pull request. In Mode B, BOTH the App .pem key AND the GitHub installation token stay inside the Broker—zero GitHub credentials enter the sandbox.',
      tryItPrompt:
        'Switch between Mode A and Mode B to watch which credentials cross into the agent sandbox.',
      inspectButtonLabel: 'Inspect broker boundary',
      visibleControlIds: ['brokerMode'],
      audioSrc: '/audio/ch8-b2.mp3',
      cues: [
        {
          id: 'ch8-b2-c1',
          text: 'The broker offers two execution boundaries. In Mode A, it asks GitHub for a single-repository installation token and hands it to the sandbox to open a pull request.',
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
      title: 'Suppose the sandbox is compromised in Mode B. Which actions remain possible?',
      explanation:
        'Mode B (Zero-Token MCP) · Sandbox compromised · App .pem & GitHub installation token stay in Broker',
      postRevealExplanation:
        'Only allowed repo-a broker tools · Neither .pem nor any GitHub installation token is in the sandbox, and repo-b is refused 403—but its broker access token still permits repo-a tools.',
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
          text: 'Suppose the agent is compromised while using Mode B. Prompt injection can cause unintended tool use. Here we assume control of the sandbox to test the boundary.',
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
          text: 'However, the compromised agent can still use its broker access token, so it can still ask the broker to run allowed actions on repo-a—which is why broker policy and branch protection remain essential.',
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
      label: 'Assume sandbox compromise',
      activeLabel: 'Sandbox compromised (reset)',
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
      aud: 'https://auth.broker.acme.internal',
      iat: 1775600000,
      jti: 'wag_capstone_01',
      exp: 1775600045,
    };
    const rawWag = buildSimulatedJwt(wagHeader, wagPayload, 'capstone-wag');
    const maskedWag = `${rawWag.slice(0, 18)}••••${rawWag.slice(-10)}`;

    const { appJwtInspector, ghsToken, maskedGhs } = githubInstallation(['repo-a'], { pull_requests: 'write' });
    const githubExchange = { ...appJwtInspector, senderLabel: 'Credential Broker' };
    const service = isZeroToken ? 'https://broker.acme.internal/mcp' : 'https://broker.acme.internal/credentials';
    const access = isZeroToken ? 'example_mcp_access_01' : 'example_broker_access_01';
    const grant: InspectorTargetData = {
      id: 'cap-grant', kind: 'packet', title: 'Trade the workload grant for broker access',
      subtitle: 'WAG draft-02 · JWT bearer grant', senderLabel: 'Sandbox', receiverLabel: 'Broker authorization server',
      verdictLabel: '200 · Broker access token', verdictTone: 'allowed',
      summary: 'The authorization server checks its trusted workload provider, subject, audience, lifetime and policy. It issues access to the requested broker service.',
      whyItMatters: 'The short-lived assertion has a different audience from the credential the service accepts.',
      http: { method: 'POST', url: 'https://auth.broker.acme.internal/token',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: maskedWag, resource: service }).toString(),
        responseStatus: '200 OK', responseBody: { access_token: access, token_type: 'Bearer', expires_in: 45 } },
      token: { rawToken: rawWag, maskedToken: maskedWag, isExampleData: true, tokenTypeLabel: 'Workload grant', header: wagHeader, payload: wagPayload },
    };
    function brokerCall(denied: boolean): InspectorTargetData {
      const repo = denied ? 'repo-b' : 'repo-a';
      const pending = denied && step3Pending;
      const mcpResult = { jsonrpc: '2.0', id: 1, result: { content: [{ type: 'text', text: 'Opened PR #42' }] } };
      return {
        id: `cap-broker-call-${repo}`, kind: 'packet', title: isZeroToken ? 'Request an MCP tool' : 'Request a scoped GitHub credential',
        subtitle: 'Broker service checks token and agent policy', senderLabel: 'Sandbox', receiverLabel: 'Credential Broker',
        verdictLabel: pending ? 'Awaiting decision' : denied ? '403 · Refused' : '200 · Allowed',
        verdictTone: pending ? 'pending' : denied ? 'refused' : 'allowed',
        verdictSentence: denied ? 'Broker policy permits only repo-a. The request for repo-b ends here.' : isZeroToken
          ? 'The sandbox receives the tool result. The broker holds the installation token.' : 'Broker policy allows the sandbox to receive a repo-a installation token.',
        summary: 'The service verifies the access token issued for this endpoint and checks the requested repository.',
        whyItMatters: 'A compromised caller can still request operations its broker policy permits.',
        http: { method: 'POST', url: service, headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json',
          Accept: isZeroToken ? 'application/json, text/event-stream' : 'application/json' },
          body: isZeroToken ? { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'open_pull_request', arguments: { repo, head: 'update', base: 'main' } } } : { repository: repo },
          responseStatus: pending ? 'Awaiting decision' : denied ? '403 Forbidden' : '200 OK',
          responseBody: pending ? undefined : denied ? { error: 'repo_outside_policy' } : isZeroToken ? mcpResult : { token: maskedGhs, repository: repo } },
        token: { rawToken: access, isExampleData: true, tokenTypeLabel: 'Broker access token', opaquePreview: { intended_resource: service, expires_in: 45 } },
      };
    }
    function repositoryCall(denied: boolean): InspectorTargetData {
      const repo = denied ? 'repo-b' : 'repo-a';
      return {
        id: `cap-github-call-${repo}`, kind: 'packet', title: `Open a pull request on acme/${repo}`,
        subtitle: 'GitHub checks installation access', senderLabel: isZeroToken ? 'Credential Broker' : 'Sandbox', receiverLabel: `acme/${repo}`,
        verdictLabel: denied ? '403 · Refused' : '201 · PR opened', verdictTone: denied ? 'refused' : 'allowed',
        summary: denied ? 'This installation token cannot access repo-b. A private repository may also return 404.' : 'The repo-a installation token grants pull_requests:write.',
        whyItMatters: 'GitHub enforces the same repository and permission limits wherever this credential is presented.',
        http: { method: 'POST', url: `https://api.github.com/repos/acme/${repo}/pulls`,
          headers: { Authorization: `Bearer ${ghsToken}` }, maskedHeaders: { Authorization: `Bearer ${maskedGhs}` },
          body: { title: 'Update configuration', head: 'update', base: 'main' }, responseStatus: denied ? '403 Forbidden' : '201 Created' },
        token: { rawToken: ghsToken, maskedToken: maskedGhs, isExampleData: true, tokenTypeLabel: 'Scoped GitHub installation token' },
      };
    }
    const allowedBroker = brokerCall(false);
    const allowedRepo = repositoryCall(false);
    const capstoneInspector = injected ? (isZeroToken ? brokerCall(true) : repositoryCall(true)) : allowedBroker;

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
          ? 'COMPROMISED'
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

    nodes.push({ id: 'cap-as', role: 'authority', label: 'Broker auth server', x: 465, y: 85, inspector: grant });
    const edges: EdgeSpec[] = [
      { id: 'cap-1-wag', from: 'cap-widp', to: 'cap-sandbox', status: 'active', label: '45s workload grant' },
    ];
    const packets: PacketSpec[] = [];
    const exchanges: StationaryExchangeRow[] = [];
    function hop(id: string, from: string, to: string, label: string, inspector: InspectorTargetData, kind: PacketSpec['kind'], curveOffset = 0) {
      const status = inspector.verdictTone === 'refused' ? 'blocked' : inspector.verdictTone === 'pending' ? 'active' : 'verified';
      edges.push({ id, from, to, label, inspector, status, curveOffset });
      exchanges.push({ id: `ex-${id}`, edgeId: id, sender: inspector.senderLabel!, receiver: inspector.receiverLabel!,
        operation: label, verdictLabel: inspector.verdictLabel!, verdictTone: inspector.verdictTone!, inspector });
      if (stepIndex > 0) packets.push({ id: `pkt-${id}`, edgeId: id, kind, label, inspector, status: status === 'active' ? 'normal' : status });
    }
    hop('cap-2-present', 'cap-sandbox', 'cap-as', 'Exchange grant', grant, 'jwt_assertion', -15);
    hop('cap-service', 'cap-sandbox', 'cap-broker', isZeroToken ? 'Call MCP tool' : 'Request credential', allowedBroker, 'bearer_token');
    hop('cap-3-gh-mint', 'cap-broker', 'cap-gh-auth', 'Request installation token', githubExchange, 'jwt_assertion');
    if (!isZeroToken) {
      const delivered: InspectorTargetData = { ...allowedBroker, id: 'cap-delivered', title: 'Broker returns repo-a credential',
        senderLabel: 'Credential Broker', receiverLabel: 'Sandbox', token: allowedRepo.token };
      hop('cap-4-return-ghs', 'cap-broker', 'cap-sandbox', 'Return scoped token', delivered, 'bearer_token', 55);
    }
    hop(isZeroToken ? 'cap-4-mcp-exec' : 'cap-5-git-push', isZeroToken ? 'cap-broker' : 'cap-sandbox', 'cap-repo-a', 'Open PR', allowedRepo, 'bearer_token', 35);
    if (injected) hop('cap-attack-repob', 'cap-sandbox', isZeroToken ? 'cap-broker' : 'cap-repo-b', 'Request repo-b', capstoneInspector, 'bearer_token', -65);

    return {
      nodes,
      edges,
      packets,
      exchanges,
      tryItOutcome:
        stepIndex === 3 || (isStep3 && !step3Pending)
          ? isZeroToken
            ? 'Mode B active: both .pem and ghs_ stay in the Broker; sandbox uses a broker access token and is restricted to allowed repo-a tools.'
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
      defaultInspector: capstoneInspector,
    };
  },
};
