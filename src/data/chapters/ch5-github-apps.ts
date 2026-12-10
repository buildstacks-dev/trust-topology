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

export interface Ch5State extends Record<string, unknown> {
  archMode: 'github-app' | 'oauth-app' | 'fine-pat';
  selectedRepos: string[];
  selectedPerms: string[];
}

export const ch5GithubApps: ChapterDefinition<Ch5State> = {
  id: 'ch5-github-apps',
  number: 5,
  shortTitle: 'GitHub Apps',
  learnerQuestion: 'Which credential should a pull-request bot use?',
  technicalSubtitle: 'GitHub Apps, OAuth Apps, personal access tokens',
  timelineLabel: 'Vendor case study · GitHub',
  timelineSourceUrl:
    'https://blog.github.com/changelog/2026-05-15-github-app-installation-tokens-per-request-override-header/',
  timelineSourceLabel: 'GitHub Docs & Format Changelog',
  pathGroup: 'applied',
  title: 'Which credential should a pull-request bot use?',
  subtitle:
    'App registrations vs. installations, 2D repository × permission narrowing, and bot separation of duties.',
  track: 'machine-identity',
  trackLabel: 'Applied Case Study · GitHub',
  implemented: true,
  initialState: {
    archMode: 'github-app',
    selectedRepos: ['repo-a'],
    selectedPerms: ['contents:write', 'pull_requests:write'],
  },
  steps: [
    {
      id: 'ch5-beat-1',
      title: 'How does a GitHub App authenticate to GitHub?',
      explanation:
        'A GitHub account caps App registrations at 100 while allowing unlimited installations across orgs. builder-agent keeps its .pem key vaulted and signs a 10-minute App JWT to call GitHub’s installations API.',
      primaryActionLabel: 'Sign 10-minute App JWT',
      startStill: true,
      visibleControlIds: [],
      architectNote:
        'GitHub launched Apps in 2016 (years before RFC 9396 Rich Authorization Requests) with a REST JSON body to express 2D { repositories × permissions } downscoping and reuse the App JWT across /app/* management routes.',
      audioSrc: '/audio/ch5-b1.mp3',
      cues: [
        {
          id: 'ch5-b1-c1',
          text: 'An engineering team wants a bot to open pull requests on one repository without tying automation to a human employee seat.',
          highlightNodes: ['gh-app-builder'],
          durationMs: 6500,
        },
        {
          id: 'ch5-b1-c2',
          text: 'A GitHub account caps App registrations at one hundred, while allowing unlimited installations across organizations.',
          highlightNodes: ['gh-install-api'],
          durationMs: 6000,
        },
        {
          id: 'ch5-b1-c3',
          text: 'The builder app keeps its private PEM key vaulted and signs a ten-minute App JWT to authenticate to GitHub’s installations API.',
          highlightNodes: ['gh-app-builder', 'gh-install-api'],
          highlightEdges: ['gh-step1-jwt'],
          durationMs: 7500,
        },
      ],
    },
    {
      id: 'ch5-beat-2',
      title: 'Narrow access to one repository and two permissions',
      explanation:
        'The App sends POST /app/installations/482910/access_tokens with a 2D JSON body (repositories × permissions). GitHub issues a 1-hour installation credential bounded by the installation ceiling intersected with that request.',
      teachingNote:
        'Stable contract: GitHub documents both classic opaque and newer JWT-format installation tokens. Clients should treat the returned installation token as opaque regardless of its internal encoding.',
      tryItPrompt:
        'Check or uncheck target repositories and permissions to see the live JSON request body and scoped repos update.',
      inspectButtonLabel: 'Inspect token request',
      inspectDefaultTab: 'http',
      visibleControlIds: ['selectedRepos', 'selectedPerms'],
      audioSrc: '/audio/ch5-b2.mp3',
      cues: [
        {
          id: 'ch5-b2-c1',
          text: 'The app requests an installation credential narrowed to specific repositories and permissions.',
          highlightNodes: ['gh-install-api'],
          durationMs: 5500,
        },
        {
          id: 'ch5-b2-c2',
          text: 'GitHub returns a one-hour installation token bounded by the intersection of the org installation ceiling and the request body. Clients treat the token value as opaque regardless of its internal encoding.',
          highlightNodes: ['repo-a', 'repo-b', 'infra-prod'],
          durationMs: 10000,
        },
      ],
    },
    {
      id: 'ch5-beat-3',
      title: 'Can builder-agent push to infra-prod with this token?',
      explanation:
        'Org installation covers 3 repos · Token requested only: acme/repo-a',
      postRevealExplanation:
        '403 · GitHub refused the push to infra-prod because this installation token was downscoped to acme/repo-a only.',
      prediction: {
        id: 'ch5-pred-infraprod',
        prompt: '',
        options: [
          {
            id: 'allow',
            label: 'Allow',
            isCorrect: false,
            feedback:
              'Even though the org installation grants access to infra-prod, requesting repositories: ["repo-a"] narrows this specific 1-hour token strictly to repo-a.',
          },
          {
            id: 'refuse',
            label: 'Refuse',
            isCorrect: true,
            feedback:
              'GitHub enforces the intersection of the org installation ceiling AND the per-token JSON request body.',
          },
        ],
        skipLabel: 'Skip',
      },
      inspectButtonLabel: 'Inspect the checks',
      inspectDefaultTab: 'credential',
      visibleControlIds: [],
      audioSrc: '/audio/ch5-b3.mp3',
      revealAudioSrc: '/audio/ch5-b3-reveal.mp3',
      cues: [
        {
          id: 'ch5-b3-c1',
          text: 'The organization installed builder-agent across three repositories, including infra-prod.',
          highlightNodes: ['repo-a', 'repo-b', 'infra-prod'],
          durationMs: 5500,
        },
        {
          id: 'ch5-b3-c2',
          text: 'For this task, however, the installation token was requested for repo-a only.',
          highlightNodes: ['repo-a'],
          durationMs: 4500,
        },
        {
          id: 'ch5-b3-c3',
          text: 'Now builder-agent tries to push a commit to infra-prod. Should GitHub allow it?',
          highlightNodes: ['infra-prod'],
          highlightEdges: ['gh-repo-call-infra-prod'],
          durationMs: 5000,
        },
      ],
      revealCues: [
        {
          id: 'ch5-b3-r1',
          text: '403 Forbidden. Even though the org installation includes infra-prod, this installation credential was downscoped to repo-a only.',
          highlightNodes: ['infra-prod'],
          highlightEdges: ['gh-repo-call-infra-prod'],
          durationMs: 7500,
        },
      ],
    },
    {
      id: 'ch5-beat-4',
      title: 'How do two bots enforce branch protection?',
      explanation:
        'builder-agent[bot] opens a pull request on acme/repo-a; a separate review-agent[bot] installation reviews and approves it—enforcing separation of duties without human employee seats.',
      inspectButtonLabel: 'Inspect bot exchange',
      visibleControlIds: [],
      audioSrc: '/audio/ch5-b4.mp3',
      cues: [
        {
          id: 'ch5-b4-c1',
          text: 'Because builder-agent acts under its own bot identity, a separate review-agent app installation can review and approve its pull request—enforcing branch protection without human seat coupling.',
          highlightNodes: ['gh-app-builder', 'gh-app-reviewer', 'repo-a'],
          durationMs: 10000,
        },
      ],
    },
    {
      id: 'ch5-beat-5',
      title: 'Compare GitHub App, OAuth App, and Fine-Grained PAT',
      explanation:
        'Switch between GitHub App, OAuth App, and Fine-Grained PAT below to compare actor identity, scoping, and token lifetime side by side.',
      tryItPrompt:
        'Choose a GitHub credential model to compare actor identity, repo scoping, and token lifetime.',
      inspectButtonLabel: 'Inspect selected credential',
      visibleControlIds: ['archMode'],
      audioSrc: '/audio/ch5-b5.mp3',
      cues: [
        {
          id: 'ch5-b5-c1',
          text: 'Compare all three GitHub credential models: GitHub Apps give independent bot identities and per-task downscoping, legacy OAuth Apps grant broad user-level scopes, and fine-grained PATs remain bound to a human seat.',
          highlightNodes: ['gh-app-builder', 'gh-oauth-app', 'pat-ci'],
          durationMs: 12000,
        },
      ],
    },
  ],
  controls: [
    {
      id: 'archMode',
      type: 'segmented',
      label: 'Selected GitHub credential model',
      options: [
        { value: 'github-app', label: 'GitHub App' },
        { value: 'oauth-app', label: 'OAuth App' },
        { value: 'fine-pat', label: 'Fine-Grained PAT' },
      ],
    },
    {
      id: 'selectedRepos',
      type: 'checkbox-group',
      label: 'Requested repositories',
      options: [
        { value: 'repo-a', label: 'repo-a' },
        { value: 'repo-b', label: 'repo-b' },
        { value: 'infra-prod', label: 'infra-prod' },
      ],
    },
    {
      id: 'selectedPerms',
      type: 'checkbox-group',
      label: 'Requested permissions',
      options: [
        { value: 'contents:write', label: 'contents:write' },
        { value: 'pull_requests:write', label: 'pull_requests:write' },
        { value: 'administration:write', label: 'repo_creation:write' },
      ],
    },
  ],
  onStepEnter: (stepIndex, prev) => {
    if (stepIndex === 2) {
      return {
        ...prev,
        archMode: 'github-app',
        selectedRepos: ['repo-a'],
        selectedPerms: ['contents:write', 'pull_requests:write'],
      };
    }
    return {
      ...prev,
      archMode: stepIndex === 4 ? prev.archMode : 'github-app',
    };
  },
  resolveScene: (state, stepIndex, meta): ResolvedScene => {
    // Only apply 3-way switcher on Step 5 so text, diagram, and inspector NEVER contradict each other!
    const archMode =
      stepIndex === 4 &&
      (state.archMode === 'oauth-app' || state.archMode === 'fine-pat')
        ? state.archMode
        : 'github-app';

    const selectedRepos =
      stepIndex === 2
        ? ['repo-a']
        : Array.isArray(state.selectedRepos)
          ? (state.selectedRepos as string[])
          : ['repo-a'];
    const selectedPerms = Array.isArray(state.selectedPerms)
      ? (state.selectedPerms as string[])
      : ['contents:write', 'pull_requests:write'];

    const permsObj: Record<string, string> = {};
    for (const p of selectedPerms) {
      const [k, v] = p.split(':');
      if (k && v) permsObj[k] = v;
    }

    const comparison = {
      title: 'GitHub App vs. OAuth App vs. Fine-Grained PAT',
      columns: [
        { key: 'github-app', label: 'GitHub App', highlight: archMode === 'github-app' },
        { key: 'oauth-app', label: 'OAuth App', highlight: archMode === 'oauth-app' },
        { key: 'fine-pat', label: 'Fine-Grained PAT', highlight: archMode === 'fine-pat' },
      ],
      rows: [
        {
          dimension: 'Actor principal',
          values: {
            'github-app': 'Independent app[bot]',
            'oauth-app': 'Human user shadow',
            'fine-pat': 'Bound to human seat',
          },
        },
        {
          dimension: 'Scale limits',
          values: {
            'github-app': '100 regs / ∞ installs',
            'oauth-app': 'Per-user grant',
            'fine-pat': '50 active PATs / user',
          },
        },
        {
          dimension: 'Scoping model',
          values: {
            'github-app': '2D JSON (repos × perms)',
            'oauth-app': 'Coarse flat "repo" scope',
            'fine-pat': '2D static at creation',
          },
        },
        {
          dimension: 'Credential contract',
          values: {
            'github-app': '1h install token (treat as opaque)',
            'oauth-app': 'Long-lived user token',
            'fine-pat': 'Multi-day/month PAT',
          },
        },
      ],
    };

    const allRepos = [
      { id: 'repo-a', label: 'acme/repo-a', y: 205 },
      { id: 'repo-b', label: 'acme/repo-b', y: 355 },
      { id: 'infra-prod', label: 'acme/infra-prod', y: 505 },
    ];

    if (archMode === 'oauth-app') {
      const oauthInsp: InspectorTargetData = {
        id: 'ch5-oauth-mode',
        kind: 'packet',
        title: 'Legacy GitHub OAuth App token',
        subtitle: 'Coarse flat scope="repo" · Coupled to Alice’s human seat',
        senderLabel: 'Legacy OAuth App',
        receiverLabel: 'All Alice’s Repos',
        verdictLabel: 'Over-scoped',
        verdictTone: 'compromised',
        verdictSentence:
          'An OAuth App with flat scope="repo" unlocks every private repository Alice can access—including infra-prod—and breaks if Alice leaves the org.',
        summary:
          'OAuth Apps do not sign a 10-minute GitHub App JWT; they act on behalf of a human user with coarse flat scopes.',
        whyItMatters:
          'Cannot narrow a bot task down to one repository or separate builder and reviewer bot identities.',
        http: {
          method: 'POST',
          url: 'https://api.github.com/repos/acme/infra-prod/git/refs',
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: 'Bearer gho_9xL2mK7pQ4vR8nW1tY6zB3cF5hJ0dE',
          },
          maskedHeaders: {
            Accept: 'application/vnd.github+json',
            Authorization: 'Bearer gho_9xL2••••0dE',
          },
          responseStatus: '200 OK (Allowed via coarse flat "repo" scope)',
          transportNote: 'Simulated application-layer HTTP over TLS (example data).',
        },
        token: {
          rawToken: 'gho_9xL2mK7pQ4vR8nW1tY6zB3cF5hJ0dE',
          maskedToken: 'gho_9xL2••••0dE',
          isExampleData: true,
          tokenTypeLabel: 'GitHub OAuth App Token (Example Data)',
          opaquePreview: {
            principal: 'alice (human seat)',
            scope: 'repo (ALL accessible repos)',
            per_repo_narrowing: 'Not supported',
          },
        },
      };

      const nodes: ActorNodeSpec[] = [
        {
          id: 'gh-human',
          role: 'human',
          label: 'Alice (Human Seat)',
          subtitle: 'Offboarding breaks CI',
          x: 165,
          y: 230,
          badge: 'HUMAN SEAT',
          status: 'compromised',
        },
        {
          id: 'gh-oauth-app',
          role: 'client',
          label: 'Legacy OAuth App',
          subtitle: 'scope: "repo" (all)',
          x: 495,
          y: 350,
          badge: 'OVER-SCOPED',
          status: 'compromised',
        },
        ...allRepos.map((r) => ({
          id: r.id,
          role: 'resource' as const,
          label: r.label,
          subtitle: 'Unlocked by "repo"',
          x: 840,
          y: r.y,
          badge: 'EXPOSED',
          status: 'compromised' as const,
        })),
      ];

      const edges: EdgeSpec[] = [
        { id: 'gho-1', from: 'gh-human', to: 'gh-oauth-app', status: 'compromised', label: 'Flat "repo" grant', inspector: oauthInsp },
        ...allRepos.map((r) => ({
          id: `gho-${r.id}`,
          from: 'gh-oauth-app',
          to: r.id,
          status: 'compromised' as const,
          inspector: oauthInsp,
        })),
      ];

      return {
        nodes,
        edges,
        packets: [
          {
            id: 'pkt-gho',
            edgeId: 'gho-infra-prod',
            kind: 'static_key',
            label: 'gho_ (repo:*)',
            ttlLabel: 'no exp',
            status: 'compromised',
            inspector: oauthInsp,
          },
        ],
        exchanges: [
          {
            id: 'ex-ch5-oauth',
            edgeId: 'gho-infra-prod',
            sender: 'Legacy OAuth App',
            receiver: 'acme/infra-prod',
            operation: 'Push via flat "repo" scope',
            verdictLabel: 'Over-scoped',
            verdictTone: 'compromised',
            inspector: oauthInsp,
          },
        ],
        comparison,
        tryItOutcome:
          'Selected: Legacy OAuth App. Flat "repo" scope unlocks all 3 repositories and remains tied to Alice’s human seat.',
        metrics: [
          { label: 'Selected Model', value: 'OAuth App', tone: 'warn' },
          { label: 'Repo Scope', value: 'All 3 Repos (Flat)', tone: 'danger' },
        ],
        focusedMiniScene: {
          title: 'Legacy OAuth App',
          actors: [
            { label: 'OAuth App', role: 'client', badge: 'Flat "repo"' },
            { label: 'All 3 Repos', role: 'resource', badge: 'Unlocked' },
          ],
          arrowLabel: 'Unscoped user token',
          verdictLabel: 'Over-scoped',
          verdictTone: 'compromised',
        },
        defaultInspector: oauthInsp,
      };
    }

    if (archMode === 'fine-pat') {
      const patInsp: InspectorTargetData = {
        id: 'ch5-pat-mode',
        kind: 'packet',
        title: 'Fine-Grained Personal Access Token',
        subtitle: '2D-scoped at creation, but tied to Alice’s human account',
        senderLabel: 'CI Runner (Alice’s PAT)',
        receiverLabel: 'acme/repo-a',
        verdictLabel: 'Human-coupled',
        verdictTone: 'pending',
        verdictSentence:
          'Fine-grained PATs restrict access to selected repos, but stay bound to a billed employee seat with multi-day lifetimes and cannot self-approve PRs.',
        summary:
          'Great for personal developer scripts; brittle for shared team automation or autonomous bots.',
        whyItMatters:
          'When Alice changes teams or leaves, revoking her account immediately breaks every CI pipeline using her PAT.',
        http: {
          method: 'POST',
          url: 'https://api.github.com/repos/acme/repo-a/pulls',
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: 'Bearer github_pat_11AA22BB0_8kLmN9pQrStUvWxYz123456',
          },
          maskedHeaders: {
            Accept: 'application/vnd.github+json',
            Authorization: 'Bearer github_pat_••••3456',
          },
          responseStatus: '201 Created (Committed under Alice’s human seat)',
          transportNote: 'Simulated application-layer HTTP over TLS (example data).',
        },
        token: {
          rawToken: 'github_pat_11AA22BB0_8kLmN9pQrStUvWxYz123456',
          maskedToken: 'github_pat_••••3456',
          isExampleData: true,
          tokenTypeLabel: 'Fine-Grained PAT (Example Data)',
          opaquePreview: {
            principal: 'alice (human seat)',
            scoped_repos: selectedRepos,
            typical_ttl: '30–90 days',
          },
        },
      };

      const nodes: ActorNodeSpec[] = [
        { id: 'pat-human', role: 'human', label: 'Alice (PAT Owner)', subtitle: 'Max 50 PATs / user', x: 165, y: 350, badge: 'HUMAN SEAT', status: 'active' },
        { id: 'pat-ci', role: 'client', label: 'CI Pipeline Runner', subtitle: 'env: github_pat_…', x: 500, y: 350, badge: '30d PAT', status: 'active' },
        ...allRepos.map((r) => {
          const ok = selectedRepos.includes(r.id);
          return {
            id: r.id,
            role: 'resource' as const,
            label: r.label,
            subtitle: ok ? 'In PAT scope' : 'Out of PAT scope',
            x: 840,
            y: r.y,
            badge: ok ? 'SCOPED' : 'BLOCKED',
            status: ok ? ('verified' as const) : ('muted' as const),
          };
        }),
      ];

      const edges: EdgeSpec[] = [
        { id: 'pat-inject', from: 'pat-human', to: 'pat-ci', dashed: true, status: 'active', label: 'Copy-paste PAT', inspector: patInsp },
        ...allRepos.map((r) => ({
          id: `pat-e-${r.id}`,
          from: 'pat-ci',
          to: r.id,
          status: selectedRepos.includes(r.id) ? ('verified' as const) : ('mesh-bg' as const),
          inspector: patInsp,
        })),
      ];

      return {
        nodes,
        edges,
        packets: [
          {
            id: 'pkt-pat',
            edgeId: `pat-e-${selectedRepos[0] ?? 'repo-a'}`,
            kind: 'static_key',
            label: 'github_pat_',
            ttlLabel: '30d',
            inspector: patInsp,
          },
        ],
        exchanges: [
          {
            id: 'ex-ch5-pat',
            edgeId: `pat-e-${selectedRepos[0] ?? 'repo-a'}`,
            sender: 'CI Runner (Alice PAT)',
            receiver: 'acme/repo-a',
            operation: '30d static PAT',
            verdictLabel: 'Human-coupled',
            verdictTone: 'pending',
            inspector: patInsp,
          },
        ],
        comparison,
        tryItOutcome:
          'Selected: Fine-Grained PAT. Supports repo scoping, but stays tied to Alice’s human seat with multi-day lifetimes.',
        metrics: [
          { label: 'Selected Model', value: 'Fine-Grained PAT', tone: 'warn' },
          { label: 'Principal', value: 'Human Seat (alice)', tone: 'warn' },
        ],
        focusedMiniScene: {
          title: 'Fine-Grained PAT',
          actors: [
            { label: 'Alice PAT', role: 'human', badge: '30d static' },
            { label: 'acme/repo-a', role: 'resource', badge: 'Scoped' },
          ],
          arrowLabel: 'Tied to human employee seat',
          verdictLabel: 'Human-coupled',
          verdictTone: 'pending',
        },
        defaultInspector: patInsp,
      };
    }

    // Default: GitHub App architecture
    const appJwtHeader = { alg: 'RS256', typ: 'JWT' };
    const appJwtPayload = { iat: 1775599940, exp: 1775600600, iss: 'Iv23li9x8BuilderApp' };
    const rawAppJwt = buildSimulatedJwt(appJwtHeader, appJwtPayload, 'gh-app-pem');
    const maskedAppJwt = `${rawAppJwt.slice(0, 18)}••••${rawAppJwt.slice(-10)}`;

    const ghsSeed = `${selectedRepos.slice().sort().join(',')}|${selectedPerms.slice().sort().join(',')}`;
    const ghsToken = buildOpaqueGithubToken(ghsSeed);
    const maskedGhs = `${ghsToken.slice(0, 10)}••••${ghsToken.slice(-4)}`;

    const isStep3 = stepIndex === 2;
    const step3Pending = isStep3 && !meta?.predictionResolved;

    const appJwtInspector: InspectorTargetData = {
      id: 'ch5-app-jwt',
      kind: 'packet',
      title: 'GitHub App 10-minute authentication JWT',
      subtitle: 'Signed by App .pem · Authenticates the App to /app/installations',
      senderLabel: 'builder-agent App',
      receiverLabel: 'GitHub Auth API',
      verdictLabel: '201 · Issued',
      verdictTone: 'allowed',
      verdictSentence:
        'GitHub verified builder-agent’s 10-minute App JWT and issued a 1-hour installation credential narrowed to the requested repositories and permissions.',
      summary:
        'The App JWT only calls /app/* endpoints—it cannot touch repository code until exchanged for an installation token.',
      whyItMatters:
        'Separates App registration (100 per account) from org installations (unlimited) and per-task downscoping.',
      http: {
        method: 'POST',
        url: 'https://api.github.com/app/installations/482910/access_tokens',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${rawAppJwt}`,
        },
        maskedHeaders: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${maskedAppJwt}`,
        },
        body: { repositories: selectedRepos, permissions: permsObj },
        responseStatus: '201 Created',
        responseBody: {
          token: maskedGhs,
          expires_at: '2026-12-10T04:15:00Z',
          repositories: selectedRepos,
          permissions: permsObj,
        },
        transportNote: 'Simulated application-layer HTTP over TLS (example data).',
      },
      token: {
        rawToken: rawAppJwt,
        maskedToken: maskedAppJwt,
        isExampleData: true,
        tokenTypeLabel: 'GitHub App RS256 Assertion (10m max · Example Data)',
        header: appJwtHeader,
        payload: appJwtPayload,
        receiverRecordsLabel: 'Installation #482910 Ceiling Stored by GitHub',
        receiverRecords: {
          installed_repos: ['acme/repo-a', 'acme/repo-b', 'acme/infra-prod'],
          requested_subset: selectedRepos,
          contract_note: 'Treat returned installation token as opaque regardless of encoding',
        },
      },
    };

    const step3Checks: VerificationCheckItem[] = [
      {
        id: 'c5-valid',
        label: '1. Verify installation credential & 1h expiry',
        detail: 'Valid installation credential for builder-agent[bot] (Install #482910).',
        status: 'pass',
      },
      {
        id: 'c5-repo',
        label: '2. Check repository downscoping',
        detail: 'FAILED: token was narrowed to ["acme/repo-a"]; acme/infra-prod is excluded.',
        status: 'fail',
      },
    ];

    const repoCallInspector: InspectorTargetData = {
      id: `ch5-repo-${ghsSeed}-${isStep3}-${step3Pending}`,
      kind: 'packet',
      title: isStep3
        ? step3Pending
          ? 'Push to acme/infra-prod presented to GitHub'
          : 'GitHub refused push to acme/infra-prod (403)'
        : '1-hour GitHub installation token',
      subtitle:
        'Clients treat installation tokens as opaque regardless of encoding',
      senderLabel: 'builder-agent[bot]',
      receiverLabel: isStep3 ? 'acme/infra-prod' : `acme/${selectedRepos[0] ?? 'repo-a'}`,
      verdictLabel: isStep3
        ? step3Pending
          ? 'Awaiting decision'
          : '403 · Refused'
        : '201 · Allowed',
      verdictTone: isStep3
        ? step3Pending
          ? 'pending'
          : 'refused'
        : 'allowed',
      verdictSentence: isStep3
        ? step3Pending
          ? 'Org installation covers 3 repos, but this 1-hour token requested acme/repo-a only. Waiting for your decision.'
          : '403 · GitHub refused the push to infra-prod because this installation token was downscoped to acme/repo-a only.'
        : `GitHub verified builder-agent[bot]’s 1-hour installation token and allowed work on ${selectedRepos.join(', ') || 'selected repos'}.`,
      summary:
        'GitHub documents both classic opaque and newer JWT-format installation tokens. Callers always send the value as a Bearer token over TLS and treat it as opaque.',
      whyItMatters:
        'Downscoping each 1-hour installation token limits blast radius even when an App is installed org-wide.',
      http: {
        method: 'POST',
        url: isStep3
          ? 'https://api.github.com/repos/acme/infra-prod/git/refs'
          : `https://api.github.com/repos/acme/${selectedRepos[0] ?? 'repo-a'}/pulls`,
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${ghsToken}`,
        },
        maskedHeaders: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${maskedGhs}`,
        },
        responseStatus: isStep3
          ? step3Pending
            ? 'Awaiting decision'
            : '403 Forbidden (Resource not accessible by integration)'
          : '201 Created',
        transportNote: 'Simulated application-layer HTTP over TLS (example data).',
      },
      token: {
        rawToken: ghsToken,
        maskedToken: maskedGhs,
        isExampleData: true,
        tokenTypeLabel: 'GitHub Installation Access Token (1h · Example Data)',
        opaquePreview: {
          principal: 'builder-agent[bot]',
          expires_in: '3600s (1 hour)',
          client_contract: 'Treat as opaque regardless of GitHub internal format',
          repositories: selectedRepos,
          permissions: permsObj,
        },
        verificationChecks: isStep3 && !step3Pending ? step3Checks : undefined,
      },
    };

    const showReviewerBot = stepIndex === 3;
    const permCount = Object.keys(permsObj).length;

    const nodes: ActorNodeSpec[] = [
      {
        id: 'gh-app-builder',
        role: 'client',
        label: 'builder-agent[bot]',
        subtitle: 'Reg: 1 / 100 cap',
        x: 165,
        y: showReviewerBot ? 250 : 325,
        badge: 'GITHUB APP',
        status: 'active',
        vault: {
          label: 'App RSA .pem',
          locked: true,
          signingActive: stepIndex === 0,
        },
        inspector: appJwtInspector,
      },
      {
        id: 'gh-install-api',
        role: 'authority',
        label: 'GitHub Auth API',
        subtitle: 'Install #482910 (∞)',
        x: 495,
        y: 145,
        badge: '2D DOWNSCOPER',
        status: stepIndex <= 1 ? 'active' : 'normal',
        inspector: appJwtInspector,
      },
      ...allRepos.map((r) => {
        const isAllowed = selectedRepos.includes(r.id);
        const isInfraTarget = isStep3 && r.id === 'infra-prod';
        const permSummary =
          permCount === 0
            ? 'no permissions'
            : permCount <= 2
              ? Object.keys(permsObj).join(', ')
              : `${permCount} perms scoped`;
        return {
          id: r.id,
          role: 'resource' as const,
          label: r.label,
          subtitle: isInfraTarget
            ? 'In org install · excluded'
            : isAllowed
              ? permSummary
              : 'Excluded by JSON body',
          x: 840,
          y: r.y,
          badge: isInfraTarget
            ? step3Pending
              ? 'AWAITING DECISION'
              : '403 · REFUSED'
            : isAllowed
              ? 'ALLOWED'
              : 'OUT OF SCOPE',
          status: isInfraTarget
            ? step3Pending
              ? ('active' as const)
              : ('blocked' as const)
            : isAllowed
              ? ('verified' as const)
              : ('muted' as const),
          inspector: repoCallInspector,
        };
      }),
    ];

    if (showReviewerBot) {
      nodes.push({
        id: 'gh-app-reviewer',
        role: 'agent',
        label: 'review-agent[bot]',
        subtitle: 'Separate App Identity',
        x: 165,
        y: 490,
        badge: 'PR APPROVER',
        status: 'verified',
      });
    }

    const edges: EdgeSpec[] = [
      {
        id: 'gh-step1-jwt',
        from: 'gh-app-builder',
        to: 'gh-install-api',
        curveOffset: -24,
        status: stepIndex <= 1 ? 'active' : 'idle',
        label: stepIndex <= 1 ? 'POST /access_tokens' : undefined,
        inspector: appJwtInspector,
      },
      ...allRepos.map((r) => {
        const isAllowed = selectedRepos.includes(r.id);
        const isInfraTarget = isStep3 && r.id === 'infra-prod';
        return {
          id: `gh-repo-call-${r.id}`,
          from: 'gh-app-builder',
          to: r.id,
          curveOffset: r.id === 'repo-a' ? 68 : r.id === 'repo-b' ? 35 : 20,
          status: isInfraTarget
            ? step3Pending
              ? ('active' as const)
              : ('blocked' as const)
            : stepIndex >= 1 && isAllowed
              ? ('verified' as const)
              : ('mesh-bg' as const),
          label: isInfraTarget
            ? step3Pending
              ? 'Push with repo-a token'
              : '403 · Refused'
            : stepIndex >= 1 && r.id === (selectedRepos[0] ?? 'repo-a') && isAllowed
              ? '1h install token'
              : undefined,
          inspector: repoCallInspector,
        };
      }),
    ];

    if (showReviewerBot) {
      edges.push({
        id: 'gh-reviewer-approve',
        from: 'gh-app-reviewer',
        to: 'repo-a',
        curveOffset: 85,
        status: 'verified',
        label: 'Approves PR (review-agent[bot])',
      });
    }

    const packets: PacketSpec[] = [];
    const exchanges: StationaryExchangeRow[] = [];

    if (stepIndex === 0) {
      exchanges.push({
        id: 'ex-ch5-jwt',
        edgeId: 'gh-step1-jwt',
        sender: 'builder-agent App',
        receiver: 'GitHub Auth API',
        operation: 'Sign 10m App JWT',
        verdictLabel: 'Awaiting exchange',
        verdictTone: 'pending',
        inspector: appJwtInspector,
      });
    } else if (stepIndex === 1) {
      packets.push({
        id: 'pkt-ch5-jwt',
        edgeId: 'gh-step1-jwt',
        kind: 'jwt_assertion',
        label: 'App JWT',
        ttlLabel: '10m',
        inspector: appJwtInspector,
      });
      exchanges.push({
        id: 'ex-ch5-downscope',
        edgeId: 'gh-step1-jwt',
        sender: 'builder-agent App',
        receiver: 'GitHub Auth API',
        operation: `POST /access_tokens (${selectedRepos.length} repo)`,
        verdictLabel: '201 · 1h token',
        verdictTone: 'allowed',
        inspector: appJwtInspector,
      });
    } else if (isStep3) {
      packets.push({
        id: `pkt-ch5-infra-${step3Pending}`,
        edgeId: 'gh-repo-call-infra-prod',
        kind: 'bearer_token',
        label: 'repo-a token',
        ttlLabel: '1h',
        status: step3Pending ? 'normal' : 'blocked',
        inspector: repoCallInspector,
      });
      exchanges.push({
        id: `ex-ch5-infra-${step3Pending}`,
        edgeId: 'gh-repo-call-infra-prod',
        sender: 'builder-agent[bot]',
        receiver: 'acme/infra-prod',
        operation: 'Push commit',
        verdictLabel: step3Pending ? 'Awaiting decision' : '403 · Refused',
        verdictTone: step3Pending ? 'pending' : 'refused',
        inspector: repoCallInspector,
      });
    } else {
      packets.push({
        id: 'pkt-ch5-repo-a',
        edgeId: `gh-repo-call-${selectedRepos[0] ?? 'repo-a'}`,
        kind: 'bearer_token',
        label: 'Install token',
        ttlLabel: '1h',
        status: 'verified',
        inspector: repoCallInspector,
      });
      exchanges.push({
        id: 'ex-ch5-bot',
        edgeId: `gh-repo-call-${selectedRepos[0] ?? 'repo-a'}`,
        sender: 'builder-agent[bot]',
        receiver: `acme/${selectedRepos[0] ?? 'repo-a'}`,
        operation: 'Open PR',
        verdictLabel: '201 · Allowed',
        verdictTone: 'allowed',
        inspector: repoCallInspector,
      });
    }

    return {
      nodes,
      edges,
      packets,
      exchanges,
      comparison: stepIndex === 4 ? comparison : undefined,
      tryItOutcome:
        stepIndex === 4
          ? 'Selected: GitHub App. Independent bot identity, 100 registrations / ∞ installations, and 2D JSON downscoping per 1-hour token.'
          : stepIndex === 1
            ? `Downscoped request: ${selectedRepos.length} of 3 repos (${selectedRepos.join(', ') || 'none'}) · ${permCount} permission(s).`
            : undefined,
      metrics: [
        { label: 'App Cap', value: '100 regs / ∞ installs', tone: 'accent' },
        { label: 'Scoped Repos', value: `${selectedRepos.length} of 3`, tone: 'good' },
      ],
      focusedMiniScene: {
        title: isStep3 ? 'Repository boundary check' : 'GitHub App flow',
        actors: [
          { label: 'builder-agent', role: 'client', badge: 'App [bot]' },
          {
            label: isStep3 ? 'infra-prod' : 'acme/repo-a',
            role: 'resource',
            badge: isStep3 ? (step3Pending ? 'Awaiting' : '403 Refused') : 'Allowed',
          },
        ],
        arrowLabel: isStep3 ? 'Token scoped to repo-a only' : '1h installation token',
        verdictLabel: isStep3 ? (step3Pending ? 'Awaiting decision' : '403 · Refused') : '201 · Allowed',
        verdictTone: isStep3 ? (step3Pending ? 'pending' : 'refused') : 'allowed',
      },
      defaultInspector: exchanges[0]?.inspector ?? repoCallInspector,
    };
  },
};
