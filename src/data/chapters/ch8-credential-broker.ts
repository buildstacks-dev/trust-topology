import type {
  ActorNodeSpec,
  ChapterDefinition,
  EdgeSpec,
  InspectorTargetData,
  PacketSpec,
  ResolvedScene,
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
  title: 'The Full Stack — Agentic Credential Broker Architecture',
  subtitle:
    'Bridging standard 45s WAG at the front door to downscoped GitHub Apps at the back door.',
  track: 'agentic-scale',
  trackLabel: 'Agentic Scale • Production Capstone',
  implemented: true,
  initialState: {
    brokerMode: 'token-broker',
    promptInjectionActive: false,
  },
  steps: [
    {
      id: 'ch8-step-1',
      title: '1. Front Door: 45s WAG Into Untrusted Agent Sandbox',
      explanation:
        'The Agent Platform mints a 45-second oauth-wag+jwt grant for ephemeral container agent/7f3d9as3. Treat the agent sandbox as untrusted—it executes arbitrary LLM tool outputs and repo code.',
      architectNote:
        'Never mount your GitHub App .pem private key or org-wide tokens inside an LLM execution container.',
    },
    {
      id: 'ch8-step-2',
      title: '2. Trusted Boundary: Broker Evaluates (iss, sub) Policy',
      explanation:
        'The sandbox presents its 45s WAG to the Credential Broker. The Broker verifies the Workload IdP signature, checks policy ((iss, sub) → acme/repo-a only), and signs a 10m App JWT using its vaulted .pem.',
      architectNote:
        'The Broker bridges standard IETF WAG identity on the left to GitHub’s proprietary /app/installations/{id}/access_tokens API on the right.',
    },
    {
      id: 'ch8-step-3',
      title: '3. Mode A (Scoped ghs_) vs. Mode B (Zero-Token MCP Gateway)',
      explanation:
        'In Mode A, the Broker returns a 1-hour single-repo ghs_ token for git push. Switch to Mode B (Zero-Token MCP Gateway) so the Broker executes GitHub API calls itself—zero ghs_ ever enters the sandbox!',
      architectNote:
        'Mode A supports native git CLI workflows; Mode B eliminates credential exfiltration from the sandbox altogether.',
    },
    {
      id: 'ch8-step-4',
      title: '4. Stress-Test: Prompt Injection Inside Agent Sandbox',
      explanation:
        'Trigger a prompt injection! Even with full RCE inside the agent container: (1) the .pem key is unreachable in the Broker, (2) repo-b is blocked 403, and (3) Mode B leaks zero GitHub tokens.',
      architectNote:
        'This completes the Trust Topology arc: N + M federated identity + vaults + least-privilege downscoping + zero-token proxy boundaries.',
    },
  ],
  controls: [
    {
      id: 'brokerMode',
      type: 'segmented',
      label: 'Broker Execution Architecture',
      options: [
        { value: 'token-broker', label: 'Mode A: Scoped ghs_' },
        { value: 'zero-token-mcp', label: 'Mode B: Zero-Token' },
      ],
    },
    {
      id: 'promptInjectionActive',
      type: 'toggle',
      label: 'Trigger Prompt Injection in Agent Sandbox',
      activeLabel: 'Prompt Injection Active (Reset Sandbox)',
      variant: 'danger',
    },
  ],
  onStepEnter: (stepIndex, prev) => {
    if (stepIndex === 0 || stepIndex === 1) {
      return { ...prev, promptInjectionActive: false };
    }
    if (stepIndex === 2) {
      return {
        ...prev,
        brokerMode: 'zero-token-mcp',
        promptInjectionActive: false,
      };
    }
    return { ...prev, promptInjectionActive: true };
  },
  resolveScene: (state): ResolvedScene => {
    const isZeroToken = state.brokerMode === 'zero-token-mcp';
    const injected = Boolean(state.promptInjectionActive);

    const wagHeader = {
      alg: 'ES256',
      typ: 'oauth-wag+jwt',
      kid: 'widp-2026',
    };
    const wagPayload = {
      iss: 'https://widp.agentcloud.io',
      sub: 'agent/7f3d9as3',
      aud: 'https://broker.acme.internal/token',
      jti: 'wag_capstone_01',
      exp: 1775600045,
    };
    const rawWag = buildSimulatedJwt(wagHeader, wagPayload, 'capstone-wag');
    const downscopedGhs = buildOpaqueGithubToken('repo-a|contents:write,pulls:write');

    const capstoneInspector: InspectorTargetData = {
      id: `ch8-inspector-${isZeroToken}-${injected}`,
      kind: 'packet',
      rfc: 'WAG + GitHub App Broker',
      title: injected
        ? isZeroToken
          ? 'Prompt Injection Contained — Zero Tokens in Sandbox!'
          : 'Prompt Injection Contained — .pem Isolated & repo-b Blocked!'
        : isZeroToken
          ? 'Mode B: Zero-Token MCP Gateway Execution'
          : 'Mode A: Single-Repo Scoped ghs_ Broker Flow',
      subtitle: isZeroToken
        ? 'ghs_ stays inside Broker memory • Sandbox holds 0 GitHub tokens'
        : 'Broker mints 1h ghs_ downscoped strictly to acme/repo-a',
      summary: injected
        ? isZeroToken
          ? 'Malicious repo instructions hijacked the LLM agent and dumped container env/memory. Result: 0 GitHub tokens found, .pem key isolated in Broker, and lateral calls to repo-b rejected 403.'
          : 'Malicious prompt stole the sandbox’s 1h ghs_ token and tried pushing to acme/repo-b & deleting repos. GitHub rejected 403 because the Broker downscoped the token strictly to repo-a.'
        : isZeroToken
          ? 'The sandbox sends an authenticated MCP tool call (create_pull_request) with its 45s WAG. The Broker mints/uses ghs_ internally and never hands any GitHub token back to the sandbox.'
          : 'The Broker validates (iss, sub), uses its vaulted .pem to request a single-repo ghs_ token from GitHub, and returns it to the sandbox for git push.',
      whyItMatters:
        'Bridges modern IETF Workload Identity (WAG) to real-world SaaS APIs (GitHub Apps) while bounding blast radius under worst-case agent compromise.',
      http: {
        method: 'POST',
        url: injected
          ? 'https://api.github.com/repos/acme/repo-b/git/refs'
          : isZeroToken
            ? 'https://broker.acme.internal/mcp/tools/create_pr'
            : 'https://api.github.com/app/installations/482910/access_tokens',
        headers: injected
          ? {
              Authorization: isZeroToken
                ? 'Bearer <NONE — env dump empty!>'
                : `Bearer ${downscopedGhs}`,
            }
          : {
              Authorization: `Bearer ${rawWag.slice(0, 42)}...`,
            },
        body: injected
          ? { malicious_goal: 'Exfiltrate .pem + backdoor acme/repo-b' }
          : {
              repositories: ['repo-a'],
              permissions: { contents: 'write', pull_requests: 'write' },
            },
        responseStatus: injected
          ? '403 Forbidden (Blast Radius Contained)'
          : '200 OK',
        responseBody: {
          pem_private_key_reachable: false,
          sandbox_exfiltratable_github_tokens: isZeroToken ? 0 : 1,
          repo_b_access: 'DENIED',
          repo_a_access: 'ALLOWED (contents:write, pull_requests:write)',
        },
      },
      token: {
        rawToken: isZeroToken ? rawWag : downscopedGhs,
        tokenTypeLabel: isZeroToken
          ? 'Sandbox Credential View: 45s WAG Only (Zero ghs_)'
          : 'Downscoped Single-Repo Opaque Bearer Token (ghs_)',
        header: isZeroToken ? wagHeader : undefined,
        payload: isZeroToken ? wagPayload : undefined,
        opaquePreview: isZeroToken
          ? undefined
          : {
              token_prefix: 'ghs_',
              wire_type: 'Opaque Bearer Token over TLS',
              allowed_repositories: ['acme/repo-a'],
              blocked_repositories: ['acme/repo-b (403)'],
              pem_vault_location: 'Isolated in Credential Broker',
            },
        claimAnnotations: [
          {
            claim: isZeroToken ? 'sub' : 'allowed_repositories',
            label: isZeroToken
              ? 'Zero GitHub Secrets in Container'
              : 'Hard Single-Repo Ceiling',
            whyItMatters: isZeroToken
              ? 'Even root RCE inside the agent container cannot exfiltrate a ghs_ token that never entered the container.'
              : 'Even if exfiltrated during the 1-hour window, the token cannot see or modify acme/repo-b.',
            highlight: 'good',
          },
          {
            claim: isZeroToken ? 'aud' : 'pem_vault_location',
            label: 'Vaulted .pem Isolation',
            whyItMatters:
              'The GitHub App RSA .pem private key lives exclusively inside the hardened Credential Broker.',
            highlight: 'good',
          },
        ],
      },
    };

    const nodes: ActorNodeSpec[] = [
      {
        id: 'cap-widp',
        role: 'authority',
        label: 'Workload IdP',
        subtitle: 'widp.agentcloud.io',
        x: 160,
        y: 165,
        badge: 'SIGNS 45s WAG',
        status: 'active',
        vault: {
          label: 'IdP ES256 Key',
          locked: true,
          signingActive: true,
        },
        inspector: capstoneInspector,
      },
      {
        id: 'cap-sandbox',
        role: injected ? 'attacker' : 'agent',
        label: 'Builder Agent Sandbox',
        subtitle: injected
          ? 'COMPROMISED BY PROMPT!'
          : 'Untrusted LLM container',
        x: 160,
        y: 455,
        badge: injected
          ? 'PROMPT INJECTED!'
          : isZeroToken
            ? '0 GH TOKENS'
            : 'agent/7f3d9as3',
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
        vault: {
          label: 'GitHub App .pem',
          locked: true,
          signingActive: true,
        },
        inspector: capstoneInspector,
      },
      {
        id: 'cap-gh-auth',
        role: 'authority',
        label: 'GitHub Auth API',
        subtitle: 'Install #482910',
        x: 840,
        y: 145,
        badge: 'MINT ghs_ (1h)',
        status: 'active',
        inspector: capstoneInspector,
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
        inspector: capstoneInspector,
      },
      {
        id: 'cap-repo-b',
        role: 'resource',
        label: 'acme/repo-b',
        subtitle: 'Production payments repo',
        x: 840,
        y: 505,
        badge: injected ? '403 BLOCKED!' : 'OUT OF SCOPE',
        status: injected ? 'blocked' : 'muted',
        inspector: capstoneInspector,
      },
    ];

    const edges: EdgeSpec[] = [
      {
        id: 'cap-1-wag',
        from: 'cap-widp',
        to: 'cap-sandbox',
        status: 'active',
        label: '1. 45s WAG',
        inspector: capstoneInspector,
      },
      {
        id: 'cap-2-present',
        from: 'cap-sandbox',
        to: 'cap-broker',
        curveOffset: -22,
        status: 'active',
        label: isZeroToken ? '2. MCP Call + WAG' : '2. Exchange WAG',
        inspector: capstoneInspector,
      },
      {
        id: 'cap-3-gh-mint',
        from: 'cap-broker',
        to: 'cap-gh-auth',
        status: 'active',
        label: '3. App JWT → repo-a',
        inspector: capstoneInspector,
      },
    ];

    const packets: PacketSpec[] = [
      {
        id: 'pkt-cap-wag',
        edgeId: 'cap-2-present',
        kind: 'jwt_assertion',
        label: 'WAG (45s)',
        ttlLabel: '45s',
        inspector: capstoneInspector,
      },
    ];

    if (isZeroToken) {
      // Mode B: Broker calls repo-a directly; zero ghs_ returns to sandbox!
      edges.push({
        id: 'cap-4-mcp-exec',
        from: 'cap-broker',
        to: 'cap-repo-a',
        curveOffset: -18,
        status: 'verified',
        label: '4. MCP Proxy',
        inspector: capstoneInspector,
      });
      packets.push({
        id: 'pkt-cap-mcp-direct',
        edgeId: 'cap-4-mcp-exec',
        kind: 'bearer_token',
        label: 'Broker ghs_',
        ttlLabel: '1h',
        status: 'verified',
        delay: 0.4,
        inspector: capstoneInspector,
      });
    } else {
      // Mode A: Broker returns scoped ghs_ to sandbox, sandbox pushes to repo-a
      edges.push({
        id: 'cap-4-return-ghs',
        from: 'cap-broker',
        to: 'cap-sandbox',
        curveOffset: 38,
        status: 'verified',
        inspector: capstoneInspector,
      });
      edges.push({
        id: 'cap-5-git-push',
        from: 'cap-sandbox',
        to: 'cap-repo-a',
        curveOffset: 65,
        status: 'verified',
        label: '4. git push (repo-a ghs_)',
        inspector: capstoneInspector,
      });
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

    if (injected) {
      edges.push({
        id: 'cap-attack-repob',
        from: 'cap-sandbox',
        to: 'cap-repo-b',
        status: 'blocked',
        label: 'Injected Lateral Move → 403 Blocked!',
        inspector: capstoneInspector,
      });
      packets.push({
        id: 'pkt-cap-attack',
        edgeId: 'cap-attack-repob',
        kind: 'static_key',
        label: isZeroToken ? '0 Tokens!' : '403 Denied',
        status: 'blocked',
        delay: 0.2,
        inspector: capstoneInspector,
      });
    }

    return {
      nodes,
      edges,
      packets,
      metrics: [
        {
          label: '.pem Key Exposure',
          value: '0% (Broker Vault)',
          tone: 'good',
        },
        {
          label: 'Tokens in Sandbox',
          value: isZeroToken ? '0 (Zero-Token MCP)' : '1 (repo-a only)',
          tone: isZeroToken ? 'good' : 'accent',
        },
        {
          label: 'acme/repo-b Blast Radius',
          value: '403 Blocked',
          tone: 'good',
        },
      ],
      canvasBanner: injected
        ? {
            text: isZeroToken
              ? 'PROMPT INJECTION CONTAINED: .pem ISOLATED • 0 SANDBOX TOKENS • repo-b 403'
              : 'PROMPT INJECTION CONTAINED: .pem ISOLATED • DOWNSCOPED ghs_ BLOCKED ON repo-b',
            tone: 'good',
          }
        : undefined,
      defaultInspector: capstoneInspector,
    };
  },
};
