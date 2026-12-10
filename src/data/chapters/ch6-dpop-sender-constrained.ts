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
import { buildSimulatedJwt } from '../../lib/tokenGenerator';

export type Ch6Case = 'dpop-replay-blocked' | 'bearer-replay-breach' | 'dpop-legit-allowed';

export interface Ch6State extends Record<string, unknown> {
  dpopEnabled: boolean;
  attackActive: boolean;
  replayCase: Ch6Case;
}

export const ch6DpopSenderConstrained: ChapterDefinition<Ch6State> = {
  id: 'ch6-dpop',
  number: 6,
  shortTitle: 'DPoP Proof',
  learnerQuestion: 'What makes a copied access token insufficient?',
  technicalSubtitle: 'Proof of possession · DPoP (RFC 9449)',
  timelineLabel: 'RFC 9449 · 2023',
  timelineSourceUrl: 'https://datatracker.ietf.org/doc/html/rfc9449#section-7',
  timelineSourceLabel: 'RFC 9449 §7',
  pathGroup: 'applied',
  title: 'What makes a copied access token insufficient?',
  subtitle:
    'Bind the Authorization Server’s access token to a key held only by the caller so stolen tokens cannot be replayed.',
  track: 'security-hardening',
  trackLabel: 'Security Hardening · Proof of Possession',
  implemented: true,
  initialState: {
    dpopEnabled: false,
    attackActive: false,
    replayCase: 'dpop-replay-blocked',
  },
  steps: [
    {
      id: 'ch6-beat-1',
      title: 'What happens if someone copies a plain bearer token?',
      explanation:
        'The Authorization Server issued a 1-hour plain bearer token to payments-cli. A log scraper copies that string and replays POST /payouts—Payments API cannot tell the thief from the CLI.',
      primaryActionLabel: 'Bind the token with DPoP',
      startStill: true,
      inspectButtonLabel: 'Inspect bearer breach',
      visibleControlIds: [],
      audioSrc: '/audio/ch6-b1.mp3',
      cues: [
        {
          id: 'ch6-b1-c1',
          text: 'Every access token so far has been a bearer token—whoever holds the string can spend it.',
          highlightNodes: ['dpop-client', 'dpop-resource'],
          durationMs: 5500,
        },
        {
          id: 'ch6-b1-c2',
          text: 'The Authorization Server issued a one-hour bearer token to payments-cli. If a proxy or log scraper copies that string and replays it, Payments API returns 200 OK.',
          highlightNodes: ['dpop-attacker', 'dpop-resource'],
          highlightEdges: ['dpop-replay-call'],
          durationMs: 9500,
        },
      ],
    },
    {
      id: 'ch6-beat-2',
      title: 'Two separate signed artifacts: Access Token + DPoP Proof',
      explanation:
        'payments-cli generates an ephemeral ES256 key pair and signs a per-request DPoP proof. The Authorization Server stamps that public key’s thumbprint (cnf.jkt) into the Access Token it issues.',
      teachingNote:
        'Notice two distinct signers: the Authorization Server signs the Access Token (with cnf.jkt); payments-cli signs a fresh DPoP Proof JWT for every HTTP request (htm, htu, ath). DPoP also works with opaque tokens. A token-endpoint proof establishes the key before issuance, so it has no access-token hash.',
      inspectButtonLabel: 'Inspect access token',
      visibleControlIds: [],
      audioSrc: '/audio/ch6-b2.mp3',
      cues: [
        {
          id: 'ch6-b2-c1',
          text: 'DPoP binds the access token to a key held only by payments-cli.',
          highlightNodes: ['dpop-client'],
          durationMs: 4500,
        },
        {
          id: 'ch6-b2-c2',
          text: 'The CLI creates an ephemeral ES256 key pair and signs a per-request DPoP proof. The Authorization Server stamps that public key’s thumbprint into the access token it issues.',
          highlightNodes: ['dpop-as', 'dpop-client'],
          highlightEdges: ['dpop-mint'],
          durationMs: 9500,
        },
        {
          id: 'ch6-b2-c3',
          text: 'Each API request now carries two separate signed artifacts: the issuer’s access token and the CLI’s fresh request proof.',
          highlightEdges: ['dpop-legit-call'],
          durationMs: 7500,
        },
      ],
    },
    {
      id: 'ch6-beat-3',
      title: 'Should Payments API execute this replayed payout?',
      explanation:
        'Valid AS-signed token (cnf.jkt bound to payments-cli) · Attacker lacks the CLI’s ES256 private key',
      postRevealExplanation:
        '401 · Payments API refused the replay because the attacker cannot sign a DPoP proof matching cnf.jkt.',
      prediction: {
        id: 'ch6-pred-dpop-replay',
        prompt: '',
        options: [
          {
            id: 'allow',
            label: 'Allow',
            isCorrect: false,
            feedback:
              'Under RFC 9449 §7, Payments API requires a fresh DPoP proof whose public key thumbprint matches the token’s cnf.jkt binding.',
          },
          {
            id: 'refuse',
            label: 'Refuse',
            isCorrect: true,
            feedback:
              'Without payments-cli’s non-exportable ES256 private key, the attacker cannot produce a matching DPoP proof—so Payments API refuses with 401.',
          },
        ],
        skipLabel: 'Skip',
        revealStatePatch: { replayCase: 'dpop-replay-blocked' },
      },
      inspectButtonLabel: 'Inspect the checks',
      inspectDefaultTab: 'credential',
      tryItButtonLabel: 'Try another case',
      tryItPrompt:
        'Switch between a plain bearer replay, a DPoP replay without the private key, and a valid DPoP call from payments-cli.',
      deferTryItUntilReveal: true,
      visibleControlIds: ['replayCase'],
      audioSrc: '/audio/ch6-b3.mp3',
      revealAudioSrc: '/audio/ch6-b3-reveal.mp3',
      cues: [
        {
          id: 'ch6-b3-c1',
          text: 'An attacker scrapes the DPoP-bound access token from a proxy log and replays POST payouts to Payments API—without payments-cli’s private key.',
          highlightNodes: ['dpop-attacker'],
          highlightEdges: ['dpop-replay-call'],
          durationMs: 8500,
        },
        {
          id: 'ch6-b3-c2',
          text: 'Should Payments API execute the payout?',
          highlightNodes: ['dpop-resource'],
          durationMs: 3000,
        },
      ],
      revealCues: [
        {
          id: 'ch6-b3-r1',
          text: 'Payments refuses the request. The token says a matching proof is required, and this caller supplied none. There is no proof signature to verify.',
          highlightNodes: ['dpop-resource'],
          highlightEdges: ['dpop-replay-call'],
          durationMs: 9500,
        },
        {
          id: 'ch6-b3-r2',
          text: 'A copy of the token alone cannot authorize this payout.',
          highlightNodes: ['dpop-client'],
          durationMs: 5000,
        },
      ],
    },
    {
      id: 'ch6-beat-4',
      title: 'Compare plain bearer vs. DPoP sender-constrained proofs',
      explanation:
        'Toggle DPoP and token theft below to compare how Payments API decides when an attacker replays a copied token.',
      tryItPrompt: 'Toggle DPoP (RFC 9449) and Steal & replay token.',
      inspectButtonLabel: 'Inspect exchange',
      visibleControlIds: ['dpopEnabled', 'attackActive'],
      architectNote:
        'mTLS (RFC 8705) constrains tokens at the TLS transport layer; DPoP (RFC 9449) constrains them at the HTTP application layer across proxies and CDNs.',
      audioSrc: '/audio/ch6-b4.mp3',
      cues: [
        {
          id: 'ch6-b4-c1',
          text: 'Toggle between plain bearer tokens and DPoP sender-constrained proofs to compare how Payments API responds when a token leaks.',
          highlightNodes: ['dpop-resource', 'dpop-attacker'],
          durationMs: 8000,
        },
      ],
    },
  ],
  controls: [
    {
      id: 'replayCase',
      type: 'segmented',
      label: 'Compare replay outcomes at Payments API',
      options: [
        { value: 'dpop-replay-blocked', label: 'DPoP thief (401)' },
        { value: 'bearer-replay-breach', label: 'Bearer thief (200)' },
        { value: 'dpop-legit-allowed', label: 'Valid CLI + DPoP (200)' },
      ],
    },
    {
      id: 'dpopEnabled',
      type: 'toggle',
      label: 'Enable DPoP (RFC 9449)',
      activeLabel: 'DPoP Sender-Binding Active',
      variant: 'accent',
    },
    {
      id: 'attackActive',
      type: 'toggle',
      label: 'Steal & replay token',
      activeLabel: 'Replay Attack Active (Reset)',
      variant: 'danger',
    },
  ],
  onStepEnter: (stepIndex, prev) => {
    if (stepIndex === 0) {
      return { ...prev, dpopEnabled: false, attackActive: true, replayCase: 'bearer-replay-breach' };
    }
    if (stepIndex === 1) {
      return { ...prev, dpopEnabled: true, attackActive: false, replayCase: 'dpop-legit-allowed' };
    }
    if (stepIndex === 2) {
      return { ...prev, dpopEnabled: true, attackActive: true, replayCase: 'dpop-replay-blocked' };
    }
    return { ...prev, dpopEnabled: true, attackActive: true };
  },
  resolveScene: (state, stepIndex, meta): ResolvedScene => {
    const isStep3 = stepIndex === 2;
    const step3Pending = isStep3 && !meta?.predictionResolved;

    const replayCase: Ch6Case = isStep3
      ? state.replayCase === 'bearer-replay-breach' ||
        state.replayCase === 'dpop-legit-allowed'
        ? state.replayCase
        : 'dpop-replay-blocked'
      : Boolean(state.dpopEnabled)
        ? Boolean(state.attackActive)
          ? 'dpop-replay-blocked'
          : 'dpop-legit-allowed'
        : Boolean(state.attackActive)
          ? 'bearer-replay-breach'
          : 'dpop-legit-allowed';

    const dpopEnabled =
      isStep3 ? replayCase !== 'bearer-replay-breach' : Boolean(state.dpopEnabled);
    const attackActive =
      isStep3 ? replayCase !== 'dpop-legit-allowed' : Boolean(state.attackActive);

    const jkt = '0ZcOCORZNYy-DWpqq30jZyJGHTN0d2HglBV3uiguA4I';

    // Artifact 1: Access Token (Signed by Authorization Server!)
    const atHeader = { alg: 'RS256', typ: 'at+jwt', kid: 'as-root-2026' };
    const atPayload: Record<string, unknown> = {
      iss: 'https://auth.acme.internal',
      sub: 'svc_payments_cli',
      aud: 'https://payments-api.internal',
      scope: 'payouts:execute',
      client_id: 'svc_payments_cli',
      iat: 1775600000,
      jti: 'payments-access-01',
      exp: 1775603600,
      ...(dpopEnabled ? { cnf: { jkt } } : {}),
    };
    const rawAt = buildSimulatedJwt(atHeader, atPayload, 'dpop-at');
    const maskedAt = `${rawAt.slice(0, 18)}••••${rawAt.slice(-10)}`;

    // Artifact 2: Per-Request DPoP Proof JWT (Signed by payments-cli!)
    const proofHeader = {
      typ: 'dpop+jwt',
      alg: 'ES256',
      jwk: {
        kty: 'EC',
        crv: 'P-256',
        x: 'l8tFrhx-34tV3hRICRDY9zCkDlpBhF42UQUfWVAWBFs',
        y: '9VE4jf_Ok_o64zbTTlcuNJajHmt6v9TDVrU0CdvGRDA',
      },
    };
    const proofPayload = {
      jti: 'proof_881a2c9e7b11',
      htm: 'POST',
      htu: 'https://payments-api.internal/v1/payouts',
      iat: 1775600125,
      // SHA-256 of the serialized bound token above. The fixture test checks the exact bytes.
      ath: 'kcWpCG6zYOErv0QFQiYZ5fCfvk5GhiZ_GpdYSrYEjrk',
    };
    const rawProof = buildSimulatedJwt(proofHeader, proofPayload, 'cli-es256');
    const maskedProof = `${rawProof.slice(0, 18)}••••${rawProof.slice(-10)}`;

    // Separate Inspector for Artifact 1: AS-Signed Access Token
    const accessTokenInspector: InspectorTargetData = {
      id: `ch6-artifact-at-${dpopEnabled}`,
      kind: 'packet',
      rfc: dpopEnabled ? 'RFC 9449 §6 (Bound Access Token)' : 'RFC 6750 (Plain Bearer)',
      title: dpopEnabled
        ? 'Artifact 1 · Access Token (signed by Authorization Server)'
        : 'Plain Bearer Access Token (signed by Authorization Server)',
      subtitle: dpopEnabled
        ? 'Stamps cnf.jkt binding to payments-cli’s ES256 public key'
        : 'Unbound bearer token — no cnf.jkt key confirmation',
      senderLabel: 'Authorization Server',
      receiverLabel: 'payments-cli',
      verdictLabel: dpopEnabled ? 'Key-bound (cnf.jkt)' : 'Unbound bearer',
      verdictTone: dpopEnabled ? 'allowed' : 'pending',
      verdictSentence: dpopEnabled
        ? 'The Authorization Server signed this Access Token and stamped payments-cli’s public key thumbprint into cnf.jkt.'
        : 'The Authorization Server signed this plain bearer token without any caller key binding.',
      summary:
        'Keep the two signers distinct: the Authorization Server issues and signs this Access Token; payments-cli signs the separate DPoP Proof header.',
      whyItMatters:
        'Because cnf.jkt is signed inside the Access Token by the Authorization Server, an attacker cannot replace it with their own key.',
      token: {
        rawToken: rawAt,
        maskedToken: maskedAt,
        isExampleData: true,
        tokenTypeLabel: 'Access Token (Signed by Authorization Server · Example Data)',
        header: atHeader,
        payload: atPayload,
        claimAnnotations: dpopEnabled
          ? [
              {
                claim: 'cnf',
                label: 'Key Thumbprint Binding',
                whyItMatters:
                  'Pins this Access Token to payments-cli’s ES256 public key thumbprint (jkt).',
                highlight: 'good',
              },
            ]
          : [
              {
                claim: 'exp',
                label: '1-Hour Unbound Window',
                whyItMatters: 'Anyone who copies this token can replay it until exp.',
                highlight: 'danger',
              },
            ],
      },
    };

    // Separate Inspector for Artifact 2: CLI-Signed DPoP Proof
    const dpopProofInspector: InspectorTargetData = {
      id: 'ch6-artifact-proof',
      kind: 'packet',
      rfc: 'RFC 9449 §4.2 (DPoP Proof)',
      title: 'Artifact 2 · Per-Request DPoP Proof (signed by payments-cli)',
      subtitle: 'Fresh ES256 proof binding HTTP method, URL, and access token hash',
      senderLabel: 'payments-cli (ES256 Key)',
      receiverLabel: 'Payments API',
      verdictLabel: 'Proof signed by CLI',
      verdictTone: 'info',
      verdictSentence:
        'payments-cli signs a fresh dpop+jwt header for each HTTP request using its non-exportable ES256 private key.',
      summary:
        'The DPoP proof proves live possession of the private key corresponding to cnf.jkt AND binds this exact POST /v1/payouts request.',
      whyItMatters:
        'This resource proof covers method, URI without query or fragment, and the access-token hash. It leaves the payout body unsigned. Freshness and replay checks limit reuse.',
      token: {
        rawToken: rawProof,
        maskedToken: maskedProof,
        isExampleData: true,
        tokenTypeLabel: 'DPoP Proof JWT (Signed by payments-cli · Example Data)',
        header: proofHeader,
        payload: proofPayload,
        claimAnnotations: [
          {
            claim: 'htm',
            label: 'Bound HTTP Method',
            whyItMatters: 'Locks this proof strictly to POST.',
            highlight: 'good',
          },
          {
            claim: 'htu',
            label: 'Bound Target URL',
            whyItMatters: 'Locks this proof strictly to https://payments-api.internal/v1/payouts.',
            highlight: 'good',
          },
          {
            claim: 'ath',
            label: 'SHA-256 Access Token Hash',
            whyItMatters: 'Cryptographically links this DPoP proof to this specific Access Token.',
            highlight: 'good',
          },
        ],
      },
    };

    const isBlockedByDpop = attackActive && dpopEnabled && !step3Pending;
    const isBearerBreach = attackActive && !dpopEnabled;

    const rfc9449Checks: VerificationCheckItem[] = [
      {
        id: 'dpop-c1',
        label: '1. Verify AS Access Token signature & expiry',
        detail: 'Access Token is validly signed by auth.acme.internal and unexpired.',
        status: 'pass',
      },
      {
        id: 'dpop-c2',
        label: '2. Require a proof, then verify its ES256 signature',
        detail: isBlockedByDpop
          ? 'FAILED: no DPoP header was presented.'
          : 'Valid ES256 proof signed by caller.',
        status: isBlockedByDpop ? 'fail' : 'pass',
      },
      {
        id: 'dpop-c3',
        label: '3. Match proof JWK thumbprint == token cnf.jkt',
        detail: isBlockedByDpop
          ? 'Skipped. No proof key was presented.'
          : 'Public key thumbprint matches cnf.jkt stamped by Authorization Server.',
        status: isBlockedByDpop ? 'neutral' : 'pass',
      },
      {
        id: 'dpop-c4',
        label: '4. Verify request details (htm, htu, ath, iat)',
        detail: isBlockedByDpop
          ? 'Skipped. No proof was presented.'
          : 'Matches POST, /v1/payouts, and SHA-256 hash of Access Token.',
        status: isBlockedByDpop ? 'neutral' : 'pass',
      },
    ];

    const replayVerdictLabel = step3Pending
      ? 'Awaiting decision'
      : isBlockedByDpop
        ? '401 · Refused'
        : isBearerBreach
          ? '200 · Breach'
          : '200 · Allowed';

    const replayInspector: InspectorTargetData = {
      id: `ch6-decision-${replayCase}-${step3Pending}`,
      kind: 'packet',
      rfc: dpopEnabled ? 'RFC 9449 §7' : 'RFC 6750 Threat',
      title: step3Pending
        ? 'Copied DPoP-bound token presented by attacker'
        : isBlockedByDpop
          ? 'Payments API refused replay (401 · Missing proof)'
          : isBearerBreach
            ? 'Payments API allowed stolen bearer replay (200 · Breach)'
            : dpopEnabled ? 'Payments API verified DPoP proof & allowed payout (200)' : 'Payments API accepted the CLI’s bearer token (200)',
      subtitle: dpopEnabled
        ? (attackActive ? 'Bound token presented alone' : 'Bound token with per-request proof')
        : 'Authorization: Bearer <AS token> (no proof of possession)',
      senderLabel: attackActive ? 'Attacker (Log Tap)' : 'payments-cli',
      receiverLabel: 'Payments API',
      verdictLabel: replayVerdictLabel,
      verdictTone: step3Pending
        ? 'pending'
        : isBlockedByDpop
          ? 'refused'
          : isBearerBreach
            ? 'compromised'
            : 'allowed',
      verdictSentence: step3Pending
        ? 'The attacker replayed payments-cli’s copied DPoP-bound token without the CLI’s ES256 private key. Waiting for your decision.'
        : isBlockedByDpop
          ? '401 · Payments API refused the replay because the attacker cannot sign a DPoP proof matching cnf.jkt.'
          : isBearerBreach
            ? '200 · Breach: Payments API accepted the stolen plain bearer token because it has no key binding.'
            : !dpopEnabled ? '200 · Payments accepted the CLI’s unexpired bearer token for this API and its payouts:execute scope.' : '200 · Payments API matched the CLI’s ES256 DPoP proof to cnf.jkt and executed POST /v1/payouts.',
      summary: dpopEnabled
        ? 'Payments API verifies BOTH the Authorization Server’s Access Token and the caller’s per-request DPoP proof.'
        : 'Without proof of possession, a copied bearer token acts like cash for its entire 1-hour lifetime.',
      whyItMatters:
        'A copied access token alone cannot satisfy a DPoP-protected resource.',
      http: {
        method: 'POST',
        url: 'https://payments-api.internal/v1/payouts',
        headers: dpopEnabled
          ? {
              Host: 'payments-api.internal',
              Authorization: `DPoP ${rawAt}`,
              ...(!attackActive ? { DPoP: rawProof } : {}),
            }
          : {
              Host: 'payments-api.internal',
              Authorization: `Bearer ${rawAt}`,
            },
        maskedHeaders: dpopEnabled
          ? {
              Host: 'payments-api.internal',
              Authorization: `DPoP ${maskedAt}`,
              ...(!attackActive ? { DPoP: maskedProof } : {}),
            }
          : {
              Host: 'payments-api.internal',
              Authorization: `Bearer ${maskedAt}`,
            },
        responseStatus: step3Pending
          ? 'Awaiting decision'
          : isBlockedByDpop
            ? '401 Unauthorized (invalid_dpop_proof)'
            : isBearerBreach
              ? '200 OK (Unauthorized payout executed!)'
              : '200 OK',
        transportNote: 'Simulated application-layer HTTP over TLS (example data).',
      },
      token: {
        rawToken: rawAt,
        maskedToken: maskedAt,
        isExampleData: true,
        tokenTypeLabel: 'AS-Signed Access Token Checked by Payments API (Example Data)',
        header: atHeader,
        payload: atPayload,
        verificationChecks: dpopEnabled && !step3Pending ? rfc9449Checks : undefined,
        receiverRecordsLabel: 'Receiver Checks at Payments API',
        receiverRecords: {
          expected_scheme: dpopEnabled ? 'DPoP (requires matching ES256 proof)' : 'Bearer (string possession only)',
          token_bound_thumbprint: dpopEnabled ? jkt : 'none',
        },
      },
    };

    const nodes: ActorNodeSpec[] = [
      {
        id: 'dpop-client',
        role: 'client',
        label: 'payments-cli',
        subtitle: dpopEnabled ? 'Signs per-call DPoP JWT' : 'Uses plain Bearer',
        x: 165,
        y: 270,
        badge: dpopEnabled ? 'DPoP CALLER' : 'BEARER CALLER',
        status: 'active',
        vault: dpopEnabled
          ? { label: 'ES256 Key Pair', locked: true, signingActive: true }
          : undefined,
        inspector: dpopEnabled ? dpopProofInspector : accessTokenInspector,
      },
      {
        id: 'dpop-as',
        role: 'authority',
        label: 'Authorization Server',
        subtitle: dpopEnabled ? 'Issues cnf.jkt token' : 'Issues bearer token',
        x: 495,
        y: 130,
        badge: dpopEnabled ? 'BINDS cnf.jkt' : 'ISSUER',
        status: stepIndex === 1 ? 'active' : 'normal',
        inspector: accessTokenInspector,
      },
      {
        id: 'dpop-resource',
        role: 'resource',
        label: 'Payments API',
        subtitle: dpopEnabled ? 'Checks token + DPoP proof' : 'Checks issuer, audience, expiry & permission',
        x: 835,
        y: 270,
        badge: step3Pending
          ? 'AWAITING DECISION'
          : isBearerBreach
            ? '200 · BREACH'
            : isBlockedByDpop
              ? '401 · REFUSED'
              : '200 · ALLOWED',
        status: step3Pending
          ? 'active'
          : isBearerBreach
            ? 'compromised'
            : isBlockedByDpop
              ? 'blocked'
              : 'verified',
        inspector: replayInspector,
      },
      {
        id: 'dpop-attacker',
        role: 'attacker',
        label: 'Attacker (Log Tap)',
        subtitle: attackActive
          ? dpopEnabled
            ? 'Lacks ES256 private key'
            : 'Replaying copied bearer'
          : 'Passive log scraper',
        x: 495,
        y: 500,
        badge: !attackActive
          ? 'PASSIVE'
          : step3Pending
            ? 'REPLAYING TOKEN'
            : isBlockedByDpop
              ? '401 · BLOCKED'
              : '200 · BREACH',
        status: !attackActive
          ? 'muted'
          : step3Pending
            ? 'active'
            : isBlockedByDpop
              ? 'blocked'
              : 'compromised',
        inspector: replayInspector,
      },
    ];

    const edges: EdgeSpec[] = [
      {
        id: 'dpop-mint',
        from: 'dpop-client',
        to: 'dpop-as',
        dashed: true,
        status: stepIndex === 1 ? 'active' : 'idle',
        label: dpopEnabled ? 'Issue cnf.jkt token' : 'Issue Bearer',
        inspector: accessTokenInspector,
      },
      {
        id: 'dpop-legit-call',
        from: 'dpop-client',
        to: 'dpop-resource',
        status: !attackActive || stepIndex === 1 ? 'verified' : 'idle',
        label: dpopEnabled ? 'AS Token + CLI DPoP Proof' : 'Bearer Token',
        inspector: dpopEnabled ? dpopProofInspector : accessTokenInspector,
      },
      {
        id: 'dpop-leak-tap',
        from: 'dpop-client',
        to: 'dpop-attacker',
        dashed: true,
        status: attackActive ? 'compromised' : 'mesh-bg',
        label: attackActive ? 'Copied token string' : undefined,
      },
      {
        id: 'dpop-replay-call',
        from: 'dpop-attacker',
        to: 'dpop-resource',
        status: !attackActive
          ? 'mesh-bg'
          : step3Pending
            ? 'active'
            : isBlockedByDpop
              ? 'blocked'
              : 'compromised',
        label: !attackActive
          ? undefined
          : step3Pending
            ? 'Replayed token (no ES256 key)'
            : isBlockedByDpop
              ? '401 · Missing proof'
              : '200 · Breach',
        inspector: replayInspector,
      },
    ];

    const packets: PacketSpec[] = [];
    if (!attackActive || stepIndex === 1) {
      packets.push({
        id: 'pkt-ch6-legit',
        edgeId: 'dpop-legit-call',
        kind: dpopEnabled ? 'dpop_token' : 'bearer_token',
        label: dpopEnabled ? 'Token + Proof' : 'Bearer JWT',
        ttlLabel: '1h',
        status: 'verified',
        inspector: dpopEnabled ? dpopProofInspector : accessTokenInspector,
      });
    }
    if (attackActive) {
      packets.push({
        id: `pkt-ch6-replay-${replayCase}-${step3Pending}`,
        edgeId: 'dpop-replay-call',
        kind: dpopEnabled ? 'dpop_token' : 'bearer_token',
        label: dpopEnabled ? 'No PrivKey' : 'Copied Bearer',
        ttlLabel: '1h',
        status: step3Pending
          ? 'normal'
          : isBlockedByDpop
            ? 'blocked'
            : 'compromised',
        inspector: replayInspector,
      });
    }

    const exchanges: StationaryExchangeRow[] =
      stepIndex === 1
        ? [
            {
              id: 'ex-ch6-at',
              edgeId: 'dpop-mint',
              sender: 'Auth Server',
              receiver: 'payments-cli',
              operation: 'Access Token (cnf.jkt)',
              verdictLabel: 'Signed by AS',
              verdictTone: 'allowed',
              inspector: accessTokenInspector,
            },
            {
              id: 'ex-ch6-proof',
              edgeId: 'dpop-legit-call',
              sender: 'payments-cli',
              receiver: 'Payments API',
              operation: 'DPoP Proof (htm/htu/ath)',
              verdictLabel: 'Signed by CLI',
              verdictTone: 'info',
              inspector: dpopProofInspector,
            },
          ]
        : [
            {
              id: `ex-ch6-replay-${replayCase}-${step3Pending}`,
              edgeId: attackActive ? 'dpop-replay-call' : 'dpop-legit-call',
              sender: attackActive ? 'Attacker' : 'payments-cli',
              receiver: 'Payments API',
              operation: 'POST /v1/payouts',
              verdictLabel: replayVerdictLabel,
              verdictTone: step3Pending
                ? 'pending'
                : isBlockedByDpop
                  ? 'refused'
                  : isBearerBreach
                    ? 'compromised'
                    : 'allowed',
              inspector: replayInspector,
            },
          ];

    return {
      nodes,
      edges,
      packets,
      exchanges,
      metrics: [
        {
          label: 'Protection',
          value: dpopEnabled ? 'DPoP (RFC 9449)' : 'Plain Bearer',
          tone: dpopEnabled ? 'good' : 'warn',
        },
        {
          label: 'Payments Verdict',
          value: replayVerdictLabel,
          tone: step3Pending
            ? 'warn'
            : isBlockedByDpop || isBearerBreach
              ? 'danger'
              : 'good',
        },
      ],
      focusedMiniScene: {
        title: isStep3 ? 'Replay check at Payments API' : 'DPoP proof of possession',
        actors: [
          {
            label: attackActive ? 'Attacker' : 'payments-cli',
            role: attackActive ? 'attacker' : 'client',
            badge: dpopEnabled && attackActive ? 'No ES256 key' : 'Caller',
          },
          {
            label: 'Payments API',
            role: 'resource',
            badge: replayVerdictLabel,
          },
        ],
        arrowLabel: dpopEnabled ? 'DPoP-bound token replay' : 'Plain bearer replay',
        verdictLabel: replayVerdictLabel,
        verdictTone: step3Pending
          ? 'pending'
          : isBlockedByDpop
            ? 'refused'
            : isBearerBreach
              ? 'compromised'
              : 'allowed',
      },
      defaultInspector: exchanges[0]?.inspector ?? replayInspector,
    };
  },
};
