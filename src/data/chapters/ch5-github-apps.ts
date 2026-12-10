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

export interface Ch5State extends Record<string, unknown> {
  archMode: 'github-app' | 'oauth-app' | 'fine-pat';
  selectedRepos: string[];
  selectedPerms: string[];
}

export const ch5GithubApps: ChapterDefinition<Ch5State> = {
  id: 'ch5-github-apps',
  number: 5,
  shortTitle: 'GitHub Apps',
  title: 'Real-World Deep Dive — GitHub Apps vs. OAuth Apps vs. PATs',
  subtitle:
    'Registration vs. Installation, 2D JSON downscoping, and bot separation of duties.',
  track: 'machine-identity',
  trackLabel: 'Machine Identity • Production Wire Format',
  implemented: true,
  initialState: {
    archMode: 'github-app',
    selectedRepos: ['repo-a'],
    selectedPerms: ['contents:write', 'pull_requests:write'],
  },
  steps: [
    {
      id: 'ch5-step-1',
      title: '1. Sign 10-Minute App JWT (Registration ≠ Installation)',
      explanation:
        'A GitHub account caps App registrations at 100, while allowing unlimited installations across orgs. builder-agent signs a 10-minute RS256 JWT (iss = client_id) locally with its .pem key.',
      architectNote:
        'Why proprietary REST instead of RFC 7523 /oauth/token? GitHub Apps launched in 2016 (years before RFC 9396 Rich Authorization Requests) and needed 2D JSON downscoping + /app/* management routes.',
    },
    {
      id: 'ch5-step-2',
      title: '2. Request 2D-Downscoped Installation Token',
      explanation:
        'The App sends Authorization: Bearer <app_jwt> to POST /app/installations/{id}/access_tokens with a JSON body intersecting target repositories × granular permissions.',
      architectNote:
        'Use the Downscoping Builder checkboxes below to mutate repositories and permissions (including administration:write for repo creation) in real time.',
    },
    {
      id: 'ch5-step-3',
      title: '3. Receive 1-Hour Opaque Bearer Token (ghs_...)',
      explanation:
        'GitHub returns a 1-hour ghs_... opaque bearer token over TLS—strictly bounded by the installation ceiling intersected with your JSON request.',
      architectNote:
        'Technical accuracy: ghs_... is an opaque server-side bearer token transmitted over TLS—not a JWT and never a symmetric encryption key.',
    },
    {
      id: 'ch5-step-4',
      title: '4. Bot Identity & Separation of Duties',
      explanation:
        'builder-agent[bot] pushes code and opens a PR on repo-a; a separate review-agent[bot] installation approves it—enforcing branch protection without consuming human seats.',
      architectNote:
        'Switch the 3-Way Architecture toggle below to contrast GitHub Apps against legacy OAuth Apps and human-bound Fine-Grained PATs.',
    },
  ],
  controls: [
    {
      id: 'archMode',
      type: 'segmented',
      label: '3-Way GitHub Architecture Switcher',
      options: [
        { value: 'github-app', label: 'GitHub App' },
        { value: 'oauth-app', label: 'OAuth App' },
        { value: 'fine-pat', label: 'Fine-Grained PAT' },
      ],
    },
    {
      id: 'selectedRepos',
      type: 'checkbox-group',
      label: 'Downscoping Builder — Target Repositories',
      options: [
        { value: 'repo-a', label: 'repo-a' },
        { value: 'repo-b', label: 'repo-b' },
        { value: 'infra-prod', label: 'infra-prod' },
      ],
    },
    {
      id: 'selectedPerms',
      type: 'checkbox-group',
      label: 'Downscoping Builder — Permissions JSON',
      options: [
        { value: 'contents:write', label: 'contents:write' },
        { value: 'pull_requests:write', label: 'pull_requests:write' },
        { value: 'administration:write', label: 'repo_creation:write' },
      ],
    },
  ],
  resolveScene: (state, stepIndex): ResolvedScene => {
    const archMode =
      state.archMode === 'oauth-app' || state.archMode === 'fine-pat'
        ? state.archMode
        : 'github-app';

    const selectedRepos = Array.isArray(state.selectedRepos)
      ? (state.selectedRepos as string[])
      : ['repo-a'];
    const selectedPerms = Array.isArray(state.selectedPerms)
      ? (state.selectedPerms as string[])
      : ['contents:write'];

    const permsObj: Record<string, string> = {};
    for (const p of selectedPerms) {
      const [k, v] = p.split(':');
      if (k && v) {
        permsObj[k] = v;
      }
    }

    const comparison = {
      title: 'GitHub App vs. OAuth App vs. Fine-Grained PAT',
      columns: [
        {
          key: 'github-app',
          label: 'GitHub App',
          highlight: archMode === 'github-app',
        },
        {
          key: 'oauth-app',
          label: 'OAuth App',
          highlight: archMode === 'oauth-app',
        },
        {
          key: 'fine-pat',
          label: 'Fine-Grained PAT',
          highlight: archMode === 'fine-pat',
        },
      ],
      rows: [
        {
          dimension: 'Actor Principal',
          values: {
            'github-app': 'Independent app[bot]',
            'oauth-app': 'Human user shadow',
            'fine-pat': 'Tied to human seat',
          },
        },
        {
          dimension: 'Scale Limits',
          values: {
            'github-app': '100 regs / ∞ installs',
            'oauth-app': 'Per-user grant',
            'fine-pat': '50 active PATs/user',
          },
        },
        {
          dimension: 'Scoping Model',
          values: {
            'github-app': '2D JSON (repos × perms)',
            'oauth-app': 'Coarse flat "repo" scope',
            'fine-pat': '2D static at creation',
          },
        },
        {
          dimension: 'Token Format & TTL',
          values: {
            'github-app': 'Opaque ghs_ (1 hour)',
            'oauth-app': 'Opaque gho_ (no expiry)',
            'fine-pat': 'github_pat_ (days/mos)',
          },
        },
        {
          dimension: 'PR Separation of Duties',
          values: {
            'github-app': 'builder[bot] ≠ review[bot]',
            'oauth-app': 'Acts as same human',
            'fine-pat': 'Cannot approve own PR',
          },
        },
      ],
    };

    const allRepos = [
      { id: 'repo-a', label: 'acme/repo-a', y: 170 },
      { id: 'repo-b', label: 'acme/repo-b', y: 330 },
      { id: 'infra-prod', label: 'acme/infra-prod', y: 490 },
    ];

    if (archMode === 'oauth-app') {
      const oauthInspector: InspectorTargetData = {
        id: 'ch5-oauth-legacy',
        kind: 'packet',
        title: 'Legacy GitHub OAuth App Token (gho_...)',
        subtitle: 'Coarse flat scope="repo" • Tied to Alice’s human seat',
        summary:
          'OAuth Apps use flat OAuth 2.0 scope strings ("repo") that unlock read/write access to EVERY private repository Alice can see—with no 1-hour expiry by default.',
        whyItMatters:
          'Cannot downscope to a single repository, and offboarding Alice breaks every automation pipeline using her OAuth token.',
        http: {
          method: 'POST',
          url: 'https://api.github.com/repos/acme/infra-prod/git/refs',
          headers: {
            Authorization: 'Bearer gho_9xL2mK7pQ4vR8nW1tY6zB3cF5hJ0dE',
          },
          responseStatus: '200 OK (Over-Privileged Access to infra-prod!)',
        },
        token: {
          rawToken: 'gho_9xL2mK7pQ4vR8nW1tY6zB3cF5hJ0dE',
          tokenTypeLabel: 'Opaque User OAuth Token (gho_)',
          opaquePreview: {
            acting_as_user: 'alice (Human Seat)',
            oauth_scope: 'repo (ALL public + private repos!)',
            single_repo_downscoping: 'IMPOSSIBLE',
            default_expiry: 'None until manually revoked',
          },
          claimAnnotations: [
            {
              claim: 'oauth_scope',
              label: 'Flat 1D Scope String Flaw',
              whyItMatters:
                'Flat OAuth scopes cannot express { repositories: ["repo-a"], permissions: { contents: "write" } }.',
              highlight: 'danger',
            },
          ],
        },
      };

      const nodes: ActorNodeSpec[] = [
        {
          id: 'gh-human',
          role: 'human',
          label: 'Alice (Human Seat)',
          subtitle: 'Employee leaves → CI breaks',
          x: 165,
          y: 220,
          badge: 'HUMAN COUPLED',
          status: 'compromised',
        },
        {
          id: 'gh-oauth-app',
          role: 'client',
          label: 'Legacy OAuth App',
          subtitle: 'scope: "repo" (all repos)',
          x: 495,
          y: 330,
          badge: 'OVER-SCOPED',
          status: 'compromised',
        },
        ...allRepos.map((r) => ({
          id: r.id,
          role: 'resource' as const,
          label: r.label,
          subtitle: 'unlocked by flat "repo" scope',
          x: 835,
          y: r.y,
          badge: 'ALL EXPOSED',
          status: 'compromised' as const,
        })),
      ];

      const edges: EdgeSpec[] = [
        {
          id: 'gho-1',
          from: 'gh-human',
          to: 'gh-oauth-app',
          status: 'compromised',
          label: 'Grants coarse "repo" scope',
          inspector: oauthInspector,
        },
        ...allRepos.map((r) => ({
          id: `gho-${r.id}`,
          from: 'gh-oauth-app',
          to: r.id,
          status: 'compromised' as const,
          inspector: oauthInspector,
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
            ttlLabel: '∞',
            status: 'compromised',
            inspector: oauthInspector,
          },
        ],
        comparison,
        metrics: [
          { label: 'Architecture', value: 'OAuth App (gho_)', tone: 'warn' },
          { label: 'Repo Blast Radius', value: 'All User Repos', tone: 'danger' },
        ],
        canvasBanner: {
          text: 'OAUTH APP: COARSE "repo" SCOPE UNLOCKS ALL REPOS + COUPLED TO HUMAN',
          tone: 'danger',
        },
        defaultInspector: oauthInspector,
      };
    }

    if (archMode === 'fine-pat') {
      const patInspector: InspectorTargetData = {
        id: 'ch5-fine-pat',
        kind: 'packet',
        title: 'Fine-Grained Personal Access Token (github_pat_...)',
        subtitle: '2D-scoped at creation, but still bound to a human user account',
        summary:
          'Fine-grained PATs fix repository downscoping for personal scripts, but remain tied to an individual human seat, carry multi-day/month lifetimes, and cannot self-mint per-task 1-hour tokens.',
        whyItMatters:
          'Machine workloads and AI agents need first-class non-human bot identities (GitHub Apps), not long-lived employee PATs.',
        token: {
          rawToken: 'github_pat_11AA22BB0_8kLmN9pQrStUvWxYz1234567890',
          tokenTypeLabel: 'Fine-Grained PAT (Human Principal)',
          opaquePreview: {
            principal: 'alice (Billed Human Seat)',
            scoped_repos: selectedRepos,
            typical_ttl: '30–90 days (Static in CI env)',
            pr_self_approval: 'Blocked (same human user)',
          },
          claimAnnotations: [
            {
              claim: 'principal',
              label: 'Human Seat Coupling',
              whyItMatters:
                'When Alice leaves the org, deactivating her GitHub user revokes this PAT and halts production pipelines.',
              highlight: 'warn',
            },
          ],
        },
      };

      const nodes: ActorNodeSpec[] = [
        {
          id: 'pat-human',
          role: 'human',
          label: 'Alice (PAT Owner)',
          subtitle: 'Max 50 PATs / user',
          x: 165,
          y: 330,
          badge: 'HUMAN SEAT',
          status: 'active',
        },
        {
          id: 'pat-ci',
          role: 'client',
          label: 'CI Pipeline Runner',
          subtitle: 'env: github_pat_…',
          x: 505,
          y: 330,
          badge: '30d STATIC PAT',
          status: 'active',
        },
        ...allRepos.map((r) => {
          const allowed = selectedRepos.includes(r.id);
          return {
            id: r.id,
            role: 'resource' as const,
            label: r.label,
            subtitle: allowed ? 'PAT allowed' : 'out of PAT scope',
            x: 835,
            y: r.y,
            badge: allowed ? 'SCOPED' : 'BLOCKED',
            status: allowed ? ('verified' as const) : ('muted' as const),
          };
        }),
      ];

      const targetRepo = selectedRepos[0] ?? 'repo-a';
      const edges: EdgeSpec[] = [
        {
          id: 'pat-inject',
          from: 'pat-human',
          to: 'pat-ci',
          dashed: true,
          status: 'active',
          label: 'Copy-Paste PAT',
          inspector: patInspector,
        },
        ...allRepos.map((r) => ({
          id: `pat-edge-${r.id}`,
          from: 'pat-ci',
          to: r.id,
          status: selectedRepos.includes(r.id)
            ? ('verified' as const)
            : ('mesh-bg' as const),
          inspector: patInspector,
        })),
      ];

      return {
        nodes,
        edges,
        packets: [
          {
            id: 'pkt-pat',
            edgeId: `pat-edge-${targetRepo}`,
            kind: 'static_key',
            label: 'github_pat_',
            ttlLabel: '30d',
            inspector: patInspector,
          },
        ],
        comparison,
        metrics: [
          { label: 'Principal', value: 'Human Seat (alice)', tone: 'warn' },
          {
            label: 'Scoped Repos',
            value: `${selectedRepos.length} of 3`,
            tone: 'good',
          },
        ],
        canvasBanner: {
          text: 'FINE-GRAINED PAT: SCOPED REPOS, BUT COUPLED TO HUMAN EMPLOYEE SEAT',
          tone: 'warn',
        },
        defaultInspector: patInspector,
      };
    }

    // Default & Recommended Mode: GitHub App Architecture
    const appJwtHeader = { alg: 'RS256', typ: 'JWT' };
    const appJwtPayload = {
      iat: 1775599940,
      exp: 1775600600,
      iss: 'Iv23li9x8BuilderApp',
    };
    const rawAppJwt = buildSimulatedJwt(
      appJwtHeader,
      appJwtPayload,
      'gh-app-pem'
    );

    const ghsSeed = `${selectedRepos.sort().join(',')}|${selectedPerms.sort().join(',')}`;
    const ghsToken = buildOpaqueGithubToken(ghsSeed);

    const requestBodyJson = {
      repositories: selectedRepos,
      permissions: permsObj,
    };

    const appJwtInspector: InspectorTargetData = {
      id: 'ch5-app-jwt',
      kind: 'packet',
      title: 'GitHub App 10-Minute Authentication JWT',
      subtitle: 'Signed locally by RSA .pem • Authenticates the App Registration',
      summary:
        'Proves caller is the registered builder-agent GitHub App (iss = Iv23li9x8BuilderApp). Valid only for /app/* endpoints—cannot touch repo code directly until exchanged for an Installation Access Token.',
      whyItMatters:
        'Separates App Registration (capped at 100 per account) from Org/Repo Installations (unlimited across customers and teams).',
      http: {
        method: 'POST',
        url: 'https://api.github.com/app/installations/482910/access_tokens',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${rawAppJwt}`,
          'X-GitHub-Api-Version': '2022-11-28',
        },
        body: requestBodyJson,
        responseStatus: '201 Created',
        responseBody: {
          token: ghsToken,
          expires_at: '2026-12-10T04:15:00Z',
          permissions: permsObj,
          repository_selection: 'selected',
        },
      },
      token: {
        rawToken: rawAppJwt,
        tokenTypeLabel: 'GitHub App RS256 Assertion (10m max TTL)',
        header: appJwtHeader,
        payload: appJwtPayload,
        claimAnnotations: [
          {
            claim: 'iss',
            label: 'GitHub App Client ID',
            whyItMatters:
              'Identifies 1 of up to 100 registered Apps on the owning account; supports unlimited installations.',
            highlight: 'good',
          },
          {
            claim: 'exp',
            label: 'Strict 10-Minute Maximum',
            whyItMatters:
              'GitHub rejects any App JWT with exp > 10 minutes in the future (iat backdated 60s for clock drift).',
            highlight: 'good',
          },
        ],
      },
    };

    const ghsInspector: InspectorTargetData = {
      id: `ch5-ghs-${ghsSeed}`,
      kind: 'packet',
      title: 'Opaque Installation Access Token (ghs_...)',
      subtitle: `1h Opaque Bearer Token over TLS • ${selectedRepos.length} repo(s) scoped`,
      summary:
        'An opaque server-side bearer token (never a symmetric encryption key!) minted via 2D JSON downscoping: Installation Ceiling ∩ Request Body.',
      whyItMatters:
        'Lets a central credential broker hold 1 .pem key and mint single-repo, least-privilege 1-hour ghs_ tokens on demand for ephemeral tasks.',
      http: {
        method: 'POST',
        url: `https://api.github.com/repos/acme/${selectedRepos[0] ?? 'repo-a'}/pulls`,
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${ghsToken}`,
        },
        body: requestBodyJson,
        responseStatus:
          selectedRepos.length > 0 && selectedPerms.length > 0
            ? '201 Created (Committed as builder-agent[bot])'
            : '403 Forbidden (Empty Downscoped Permissions)',
        responseBody: {
          author: 'builder-agent[bot]',
          token_format: 'Opaque Bearer Token over TLS (ghs_)',
          scoped_repositories: selectedRepos,
          granted_permissions: permsObj,
        },
      },
      token: {
        rawToken: ghsToken,
        tokenTypeLabel: 'Opaque Installation Access Token (ghs_...)',
        opaquePreview: {
          prefix: 'ghs_',
          wire_semantics: 'Opaque Bearer Token over TLS (NOT symmetric key)',
          bot_principal: 'builder-agent[bot]',
          expires_in: '3600s (1 hour, no refresh token)',
          repositories: selectedRepos,
          permissions: permsObj,
        },
        claimAnnotations: [
          {
            claim: 'wire_semantics',
            label: 'Opaque Bearer Token over TLS',
            whyItMatters:
              'Looked up in GitHub’s auth store on each HTTPS request; TLS handles wire encryption.',
            highlight: 'good',
          },
          {
            claim: 'repositories',
            label: 'Live 2D Repo Downscoping',
            whyItMatters:
              'Any repo unchecked in the JSON request is unreachable with this ghs_ token—even if the installation covers the whole org.',
            highlight: 'good',
          },
          {
            claim: 'permissions',
            label: 'Granular Resource × Verb Matrix',
            whyItMatters:
              'Replaces coarse OAuth "repo" strings with explicit capabilities like contents:write or administration:write.',
            highlight: 'good',
          },
        ],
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
          signingActive: stepIndex <= 1,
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
        status: stepIndex <= 2 ? 'active' : 'normal',
        inspector: appJwtInspector,
      },
      ...allRepos.map((r) => {
        const isAllowed = selectedRepos.includes(r.id);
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
          subtitle: isAllowed ? permSummary : 'excluded by JSON body',
          x: 840,
          y: r.y === 170 ? 205 : r.y === 330 ? 355 : 505,
          badge: isAllowed ? 'ALLOWED' : 'OUT OF SCOPE',
          status: isAllowed ? ('verified' as const) : ('muted' as const),
          inspector: ghsInspector,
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
        inspector: {
          id: 'ch5-reviewer-bot',
          kind: 'node',
          title: 'Separation of Duties: review-agent[bot]',
          subtitle: 'Distinct GitHub App identity enforcing branch protection',
          summary:
            'Because builder-agent[bot] cannot approve its own Pull Request under branch protection rules, a second independent App (review-agent[bot]) with pull_requests:write reviews and approves.',
          whyItMatters:
            'Achieves cryptographic separation of duties for autonomous CI/AI pipelines without tying either bot to a human employee.',
        },
      });
    }

    const primaryTargetRepo = selectedRepos[0] ?? 'repo-a';

    const edges: EdgeSpec[] = [
      {
        id: 'gh-step1-jwt',
        from: 'gh-app-builder',
        to: 'gh-install-api',
        curveOffset: -24,
        status: stepIndex <= 1 ? 'active' : 'idle',
        label: stepIndex <= 1 ? '1. POST /access_tokens' : undefined,
        inspector: appJwtInspector,
      },
      {
        id: 'gh-step2-ghs',
        from: 'gh-install-api',
        to: 'gh-app-builder',
        curveOffset: 42,
        status: stepIndex === 2 ? 'verified' : 'idle',
        label: stepIndex === 2 ? '2. Opaque ghs_ (1h)' : undefined,
        inspector: ghsInspector,
      },
      ...allRepos.map((r) => {
        const isAllowed = selectedRepos.includes(r.id);
        return {
          id: `gh-repo-call-${r.id}`,
          from: 'gh-app-builder',
          to: r.id,
          curveOffset:
            r.id === 'repo-a' ? 68 : r.id === 'repo-b' ? 35 : 20,
          status:
            stepIndex >= 2 && isAllowed
              ? ('verified' as const)
              : ('mesh-bg' as const),
          label:
            stepIndex >= 2 && r.id === primaryTargetRepo && isAllowed
              ? 'Bearer ghs_… (Push / PR)'
              : undefined,
          inspector: ghsInspector,
        };
      }),
    ];

    if (showReviewerBot) {
      edges.push({
        id: 'gh-reviewer-approve',
        from: 'gh-app-reviewer',
        to: primaryTargetRepo,
        curveOffset: 85,
        status: 'verified',
        label: 'Approves PR (review-agent[bot])',
      });
    }

    const packets: PacketSpec[] = [];
    if (stepIndex <= 1) {
      packets.push({
        id: 'pkt-gh-app-jwt',
        edgeId: 'gh-step1-jwt',
        kind: 'jwt_assertion',
        label: 'App JWT',
        ttlLabel: '10m',
        ttlProgress: 0.72,
        inspector: appJwtInspector,
      });
    } else if (stepIndex === 2) {
      packets.push({
        id: 'pkt-gh-mint-ghs',
        edgeId: 'gh-step2-ghs',
        kind: 'bearer_token',
        label: ghsToken.slice(0, 11),
        ttlLabel: '1h',
        ttlProgress: 0.92,
        status: 'verified',
        inspector: ghsInspector,
      });
    } else {
      if (selectedRepos.length > 0) {
        packets.push({
          id: 'pkt-gh-push',
          edgeId: `gh-repo-call-${primaryTargetRepo}`,
          kind: 'bearer_token',
          label: `${ghsToken.slice(0, 9)}…`,
          ttlLabel: '1h',
          status: 'verified',
          inspector: ghsInspector,
        });
      }
      if (showReviewerBot) {
        packets.push({
          id: 'pkt-gh-review',
          edgeId: 'gh-reviewer-approve',
          kind: 'bearer_token',
          label: 'review ghs_',
          ttlLabel: '1h',
          delay: 0.45,
          status: 'verified',
          inspector: ghsInspector,
        });
      }
    }

    return {
      nodes,
      edges,
      packets,
      comparison,
      metrics: [
        {
          label: 'Registrations Cap',
          value: '100 / account',
          subvalue: '∞ installs',
          tone: 'accent',
        },
        {
          label: 'Downscoped Repos',
          value: `${selectedRepos.length} / 3`,
          tone: selectedRepos.length === 1 ? 'good' : 'neutral',
        },
        {
          label: 'Token Type',
          value: 'Opaque ghs_ (1h)',
          tone: 'good',
        },
      ],
      defaultInspector: stepIndex <= 1 ? appJwtInspector : ghsInspector,
    };
  },
};
