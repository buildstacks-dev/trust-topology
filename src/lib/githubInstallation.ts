import type { InspectorTargetData } from './sceneTypes';
import { buildSimulatedJwt, buildOpaqueGithubToken } from './tokenGenerator';

export function githubInstallation(selectedRepos: string[], permsObj: Record<string, string>) {
  const appJwtHeader = { alg: 'RS256', typ: 'JWT' };
  const appJwtPayload = { iat: 1775599940, exp: 1775600600, iss: 'Iv23li9x8BuilderApp' };
  const rawAppJwt = buildSimulatedJwt(appJwtHeader, appJwtPayload, 'gh-app-pem');
  const maskedAppJwt = `${rawAppJwt.slice(0, 18)}••••${rawAppJwt.slice(-10)}`;

  const permissions = Object.entries(permsObj).map(([name, value]) => `${name}:${value}`).sort();
  const ghsSeed = `${selectedRepos.slice().sort().join(',')}|${permissions.join(',')}`;
  const ghsToken = buildOpaqueGithubToken(ghsSeed);
  const maskedGhs = `${ghsToken.slice(0, 10)}••••${ghsToken.slice(-4)}`;

  const appJwtInspector: InspectorTargetData = {
    id: 'github-app-exchange',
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
        expires_at: new Date((1775600000 + 3600) * 1000).toISOString(),
        repositories: selectedRepos,
        permissions: permsObj,
      },
      transportNote: 'Simulated request at 2026-04-07T22:13:20Z. Expiry is one hour after issuance.',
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

  return { appJwtInspector, ghsToken, maskedGhs, ghsSeed };
}
