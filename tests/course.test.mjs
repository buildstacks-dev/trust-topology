import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { build } from 'vite';

// Load the actual scene resolvers through the project's TypeScript build pipeline.
const bundle = await build({ configFile: false, logLevel: 'silent', build: {
  lib: { entry: 'src/data/chapters/index.ts', formats: ['es'] }, write: false, minify: false,
} });
const { ALL_CHAPTERS: chapters } = await import('data:text/javascript;base64,' + Buffer.from(bundle[0].output[0].code).toString('base64'));
function scene(chapter, step, changes = {}, resolved = true) {
  const ch = chapters[chapter - 1];
  const state = ch.onStepEnter?.(step - 1, ch.initialState) ?? ch.initialState;
  return ch.resolveScene({ ...state, ...changes }, step - 1, { predictionResolved: resolved });
}
function exchange(view, id) {
  const row = view.exchanges.find(item => item.id === id);
  assert.ok(row, `Missing exchange ${id}`);
  return row.inspector;
}
const sha256 = input => createHash('sha256').update(input).digest('base64url');

test('every deep-linked scene resolves, and all animated and selectable exchanges have endpoints', () => {
  assert.equal(chapters.length, 8);
  let steps = 0;
  for (const ch of chapters) {
    ch.steps.forEach((_, index) => {
      steps++;
      for (const resolved of [false, true]) {
        const view = scene(ch.number, index + 1, {}, resolved);
        const nodes = new Set(view.nodes.map(n => n.id));
        const edges = new Set(view.edges.map(e => e.id));
        assert.ok(view.defaultInspector.title);
        for (const item of [...view.edges, ...view.nodes, ...view.packets, ...(view.exchanges ?? [])]) {
          const token = item.inspector?.token;
          if (token?.header?.typ === 'at+jwt') {
            for (const claim of ['iss', 'sub', 'aud', 'exp', 'iat', 'jti', 'client_id']) assert.ok(token.payload[claim], item.id + ' missing ' + claim);
          }
        }
        for (const e of view.edges) assert.ok(nodes.has(e.from) && nodes.has(e.to), e.id);
        for (const item of [...view.packets, ...(view.exchanges ?? [])]) {
          if (item.edgeId) assert.ok(edges.has(item.edgeId), item.id);
        }
      }
    });
  }
  assert.equal(steps, 37);
});

test('every narration cue has an ordered timestamp and a local prerecorded asset', () => {
  const manifest = JSON.parse(readFileSync('public/audio/manifest.json'));
  for (const ch of chapters) for (const step of ch.steps) {
    for (const [src, cues] of [[step.audioSrc, step.cues], [step.revealAudioSrc, step.revealCues]]) {
      if (!src) continue;
      assert.ok(statSync('public' + src).size > 1000);
      const entry = manifest[src.split('/').pop().replace('.mp3', '')];
      assert.equal(entry.cues.length, cues.length);
      let last = 0;
      for (const cue of entry.cues) {
        assert.ok(cue.startSec >= last - 0.02 && cue.endSec > cue.startSec, src);
        last = cue.endSec;
      }
      assert.ok(Math.abs(entry.durationSec - last) < 1, src);
    }
  }
});

test('Ledger refuses the same Orders key that Orders accepts', () => {
  const view = scene(1, 4, { exposureMode: 'single-key' });
  const refused = exchange(view, 'ex-safe-ledger');
  const accepted = view.exchanges[0].inspector;
  assert.equal(refused.http.headers.Authorization, accepted.http.headers.Authorization);
  assert.match(refused.http.responseStatus, /^401/);
  assert.match(accepted.http.responseStatus, /^201/);
});

test('Checkout authenticates and receives the issued credential from the token endpoint', () => {
  const auth = scene(2, 2).defaultInspector;
  assert.match(auth.http.headers.Authorization, /^Basic /);
  assert.ok(new URLSearchParams(auth.http.body).get('resource'));
  const issued = scene(2, 3).defaultInspector;
  assert.equal(issued.http.url, auth.http.url);
  assert.equal(issued.token.payload.client_id, 'checkout');
  for (const [tokenScenario, status] of [['valid', '201'], ['wrong-aud', '401'], ['expired', '401'], ['read-only', '403']]) {
    const { http } = scene(2, 4, { tokenScenario }).defaultInspector;
    assert.ok(http.responseStatus.startsWith(status));
    if (status === '401') assert.match(http.responseHeaders['WWW-Authenticate'], /invalid_token/);
  }
});

test('the authorization redirect and code redemption agree on the PKCE challenge', () => {
  const redirect = exchange(scene(3, 2), 'ex-ch3-code').http;
  const redeem = exchange(scene(3, 3), 'ex-ch3-redeem').http;
  assert.equal(new URL(redirect.responseHeaders.Location).searchParams.get('code'), new URLSearchParams(redeem.body).get('code'));
  assert.equal(sha256(new URLSearchParams(redeem.body).get('code_verifier')), new URL(redirect.url).searchParams.get('code_challenge'));
  assert.ok(redeem.responseBody.id_token && redeem.responseBody.access_token);
  assert.equal(exchange(scene(3, 3), 'ex-ch3-at').http.url, redeem.url);
  assert.match(scene(3, 4, { apiCase: 'send-id-token' }).defaultInspector.http.responseStatus, /^401/);
});

test('client assertion audience names the issuer and each resource checks its own token', () => {
  const assertion = scene(4, 2).defaultInspector;
  assert.equal(assertion.token.header.typ, 'client-authentication+jwt');
  assert.equal(assertion.token.payload.aud, new URL(assertion.http.url).origin);
  assert.equal(scene(4, 3).defaultInspector.http.url, assertion.http.url);
  const view = scene(4, 4, { targetApi: 'tax' });
  for (const [api, status] of [['ledger', '200'], ['tax', '200'], ['audit', '401']]) {
    const selected = exchange(view, 'ex-ch4-' + api);
    assert.ok(selected.http.responseStatus.startsWith(status));
    assert.ok(selected.http.url.includes(api));
  }
});

test('GitHub enforces repository and permission independently at the selected receiver', () => {
  const permissions = { selectedPerms: ['contents:write'], selectedRepos: ['repo-a'] };
  const denied = exchange(scene(5, 2, permissions), 'ex-ch5-try-pr');
  assert.match(denied.http.responseStatus, /^403/);
  assert.match(denied.verdictSentence, /pull_requests:write/);
  const view = scene(5, 2, { ...permissions, selectedPerms: ['pull_requests:write'] });
  assert.match(exchange(view, 'ex-ch5-try-pr').http.responseStatus, /^201/);
  assert.match(view.nodes.find(n => n.id === 'repo-b').inspector.http.responseStatus, /^403/);
  assert.equal(Date.parse(view.defaultInspector.http.responseBody.expires_at) / 1000, 1775600000 + 3600);
  assert.equal(scene(5, 2, { selectedRepos: [] }).defaultInspector.http, undefined);
});

test('DPoP proof matches the serialized access token and the public key thumbprint', () => {
  const view = scene(6, 2);
  const at = exchange(view, 'ex-ch6-at').token;
  const proof = exchange(view, 'ex-ch6-proof').token;
  assert.equal(proof.payload.ath, sha256(at.rawToken));
  const { crv, kty, x, y } = proof.header.jwk;
  assert.equal(at.payload.cnf.jkt, sha256(JSON.stringify({ crv, kty, x, y })));
  for (const dpopEnabled of [true, false]) for (const attackActive of [true, false]) {
    const { http, verdictSentence } = scene(6, 4, { dpopEnabled, attackActive }).exchanges[0].inspector;
    assert.equal(Boolean(http.headers.DPoP), dpopEnabled && !attackActive);
    assert.ok(http.responseStatus.startsWith(dpopEnabled && attackActive ? '401' : '200'));
    if (!dpopEnabled && !attackActive) assert.match(verdictSentence, /bearer/);
  }
});

test('delegated grant requires both exchanges, the registered client, and the resource AS audience', () => {
  const view = scene(7, 3, { principalMode: 'id-jag' });
  assert.match(exchange(view, 'obtain-id-jag').http.body, /token-exchange/);
  const grant = view.defaultInspector;
  assert.match(grant.http.headers.Authorization, /^Basic /);
  assert.equal(grant.token.payload.client_id, 'agent-client');
  assert.equal(grant.token.payload.aud, new URL(grant.http.url).origin);
  assert.equal(grant.token.payload.sub, 'user:alice@acme.io');
  const revoked = scene(7, 4, { agentCount: 1, revokeSingleAgent: true, principalMode: 'id-jag' });
  assert.equal(revoked.defaultInspector.http.responseBody.error, 'invalid_grant');
  assert.ok(!revoked.edges.some(e => e.id === 'agent-direct-mcp'));
  assert.match(scene(7, 1).defaultInspector.http.url, /admin\/clients/);
});

test('both capstone paths use the correct credential at each receiver', () => {
  for (const brokerMode of ['token-broker', 'zero-token-mcp']) {
    const view = scene(8, 4, { brokerMode, promptInjectionActive: true });
    const hop = id => exchange(view, 'ex-' + id);
    const token = hop('cap-2-present').http.responseBody.access_token;
    assert.equal(hop('cap-service').http.headers.Authorization, 'Bearer ' + token);
    const mint = hop('cap-3-gh-mint');
    assert.equal(mint.token.header.alg, 'RS256');
    assert.match(mint.http.responseStatus, /^201/);
    const mcp = brokerMode === 'zero-token-mcp';
    const repo = hop(mcp ? 'cap-4-mcp-exec' : 'cap-5-git-push');
    assert.match(repo.http.headers.Authorization, /^Bearer ghs_/);
    if (mcp) assert.equal(hop('cap-service').http.body.method, 'tools/call');
    assert.equal(view.edges.find(e => e.id === 'cap-attack-repob').to, mcp ? 'cap-broker' : 'cap-repo-b');
  }
});
