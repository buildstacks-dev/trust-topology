import type {
  ActorNodeSpec,
  ChapterDefinition,
  EdgeSpec,
  InspectorTargetData,
  PacketSpec,
  ResolvedScene,
} from '../../lib/sceneTypes';
import { buildSimulatedJwt } from '../../lib/tokenGenerator';

export interface Ch6State extends Record<string, unknown> {
  dpopEnabled: boolean;
  attackActive: boolean;
}

export const ch6DpopSenderConstrained: ChapterDefinition<Ch6State> = {
  id: 'ch6-dpop',
  number: 6,
  shortTitle: 'DPoP Proof',
  title: 'The Bearer Token Flaw & Sender-Constrained Tokens (DPoP)',
  subtitle:
    'Binding tokens cryptographically to the caller’s private key so stolen tokens cannot be replayed.',
  track: 'security-hardening',
  trackLabel: 'Security Hardening • Proof of Possession',
  implemented: true,
  initialState: {
    dpopEnabled: false,
    attackActive: false,
  },
  steps: [
    {
      id: 'ch6-step-1',
      title: '1. Plain Bearer Tokens Act Like Cash',
      explanation:
        'By default, OAuth Access Tokens are bearer credentials ("whoever bears it, spends it"). payments-cli mints a 1-hour Bearer JWT and calls payments-api.',
      architectNote:
        'Bearer tokens simplified HTTP APIs compared to OAuth 1.0a request signing, at the cost of replay risk whenever tokens leak in logs or proxies.',
    },
    {
      id: 'ch6-step-2',
      title: '2. Bearer Token Theft & Replay Breach (200 OK!)',
      explanation:
        'An attacker scrapes the 1-hour Bearer Token from a debug log or TLS-terminating proxy and replays it from another host. payments-api responds 200 OK—breach!',
      architectNote:
        'Because plain Bearer JWTs contain no cryptographic binding to the legitimate caller’s socket or key, the Resource Server cannot detect the thief.',
    },
    {
      id: 'ch6-step-3',
      title: '3. Enable DPoP (RFC 9449): Bind cnf.jkt Thumbprint',
      explanation:
        'payments-cli generates an ephemeral ES256 key pair and proves possession at /oauth/token. The Authorization Server stamps the public key’s SHA-256 thumbprint (cnf.jkt) inside the Access Token.',
      architectNote:
        'Every API request now includes a fresh per-request DPoP proof JWT signing the HTTP method (htm), URL (htu), and access token hash (ath).',
    },
    {
      id: 'ch6-step-4',
      title: '4. Stolen Token Replay Rejected (401 Key Mismatch)',
      explanation:
        'The attacker steals the DPoP-bound Access Token again and replays it. Without payments-cli’s non-exportable ES256 private key, the attacker cannot sign a valid proof—401 Unauthorized!',
      architectNote:
        'mTLS (RFC 8705) achieves sender-constraining at the TLS transport layer; DPoP (RFC 9449) achieves it at the HTTP application layer across CDNs and proxies.',
    },
  ],
  controls: [
    {
      id: 'attackActive',
      type: 'toggle',
      label: 'Steal & Replay Bearer Token',
      activeLabel: 'Token Theft Replay Active (Reset)',
      variant: 'danger',
    },
    {
      id: 'dpopEnabled',
      type: 'toggle',
      label: 'Enable DPoP (RFC 9449)',
      activeLabel: 'DPoP Sender-Binding Active',
      variant: 'accent',
    },
  ],
  onStepEnter: (stepIndex, prev) => {
    if (stepIndex === 0) {
      return { ...prev, dpopEnabled: false, attackActive: false };
    }
    if (stepIndex === 1) {
      return { ...prev, dpopEnabled: false, attackActive: true };
    }
    if (stepIndex === 2) {
      return { ...prev, dpopEnabled: true, attackActive: false };
    }
    return { ...prev, dpopEnabled: true, attackActive: true };
  },
  resolveScene: (state): ResolvedScene => {
    const dpopEnabled = Boolean(state.dpopEnabled);
    const attackActive = Boolean(state.attackActive);

    const jktThumbprint = '0ZcOCORZNYy-DWpqq30jZyJGHTN0d2HglBV3uiguA4I';

    const atHeader = {
      alg: 'RS256',
      typ: 'at+jwt',
      kid: 'as-root-2026',
    };
    const atPayload: Record<string, unknown> = {
      iss: 'https://auth.acme.internal',
      sub: 'svc_payments_cli',
      aud: 'https://payments-api.internal',
      scope: 'payouts:execute',
      exp: 1775603600,
      ...(dpopEnabled
        ? {
            cnf: {
              jkt: jktThumbprint,
            },
          }
        : {}),
    };
    const rawAccessToken = buildSimulatedJwt(atHeader, atPayload, 'dpop-at');

    const dpopProofHeader = {
      typ: 'dpop+jwt',
      alg: 'ES256',
      jwk: {
        kty: 'EC',
        crv: 'P-256',
        x: 'l8tFrhx-34tV3hRICRDY9zCkDlpBhF42UQUfWVAWBFs',
        y: '9VE4jf_Ok_o64zbTTlcuNJajHmt6v9TDVrU0CdvGRDA',
      },
    };
    const dpopProofPayload = {
      jti: 'proof_881a2c9e7b11',
      htm: 'POST',
      htu: 'https://payments-api.internal/v1/payouts',
      iat: 1775600125,
      ath: 'fUHyO2r2Z3DZ53EsNrWBb0xWXoaNy59IiKCAqksmQEo',
    };
    const rawDpopProof = buildSimulatedJwt(
      dpopProofHeader,
      dpopProofPayload,
      'ephemeral-es256'
    );

    const legitimateInspector: InspectorTargetData = {
      id: dpopEnabled ? 'ch6-legit-dpop' : 'ch6-legit-bearer',
      kind: 'packet',
      rfc: dpopEnabled ? 'RFC 9449 (DPoP)' : 'RFC 6750 (Bearer)',
      title: dpopEnabled
        ? 'DPoP Sender-Constrained Token + Per-Request Proof'
        : 'Plain Bearer Access Token (Unbound)',
      subtitle: dpopEnabled
        ? 'cnf.jkt thumbprint verified against ES256 DPoP proof header'
        : 'Valid for any caller holding the string for 3600s',
      summary: dpopEnabled
        ? 'payments-cli sends Authorization: DPoP <token> alongside a single-use DPoP proof JWT signed by its in-memory ES256 private key.'
        : 'payments-cli sends Authorization: Bearer <token>. Possession of the token string alone grants full payout authority.',
      whyItMatters: dpopEnabled
        ? 'Stolen tokens become worthless without the caller’s non-exportable private key.'
        : 'Any log aggregator, crash dump, or middlebox that sees this string can spend it.',
      http: {
        method: 'POST',
        url: 'https://payments-api.internal/v1/payouts',
        headers: dpopEnabled
          ? {
              Host: 'payments-api.internal',
              Authorization: `DPoP ${rawAccessToken.slice(0, 44)}...`,
              DPoP: `${rawDpopProof.slice(0, 48)}...`,
            }
          : {
              Host: 'payments-api.internal',
              Authorization: `Bearer ${rawAccessToken.slice(0, 44)}...`,
            },
        responseStatus: '200 OK',
        responseBody: {
          payout_status: 'executed',
          proof_of_possession: dpopEnabled ? 'verified_es256_jkt' : 'none',
        },
      },
      token: {
        rawToken: dpopEnabled ? rawDpopProof : rawAccessToken,
        tokenTypeLabel: dpopEnabled
          ? 'Access Token cnf.jkt + DPoP Proof Claims'
          : 'Plain Bearer JWT (No cnf Claim)',
        header: dpopEnabled ? dpopProofHeader : atHeader,
        payload: dpopEnabled
          ? { ...atPayload, dpop_proof: dpopProofPayload }
          : atPayload,
        claimAnnotations: dpopEnabled
          ? [
              {
                claim: 'cnf',
                label: 'Confirmation JWK Thumbprint (cnf.jkt)',
                whyItMatters:
                  'Cryptographically pins the Access Token to payments-cli’s ES256 public key.',
                highlight: 'good',
              },
              {
                claim: 'dpop_proof',
                label: 'Per-Request Proof (htm + htu + ath)',
                whyItMatters:
                  'Binds the signature to this exact HTTP verb, URL, timestamp, and access token hash.',
                highlight: 'good',
              },
            ]
          : [
              {
                claim: 'exp',
                label: '1-Hour Replay Window',
                whyItMatters:
                  'Without a cnf key binding, anyone who copies this token can replay it until exp.',
                highlight: 'danger',
              },
            ],
      },
    };

    const replayInspector: InspectorTargetData = {
      id: dpopEnabled ? 'ch6-replay-blocked' : 'ch6-replay-breach',
      kind: 'packet',
      rfc: dpopEnabled ? 'RFC 9449 §7.1' : 'RFC 6750 Threat',
      title: dpopEnabled
        ? '401 Unauthorized — Stolen Token Replay Blocked!'
        : '200 OK Breach — Stolen Bearer Token Replayed!',
      subtitle: dpopEnabled
        ? 'Attacker lacks ES256 private key matching cnf.jkt'
        : 'Resource Server cannot distinguish thief from payments-cli',
      summary: dpopEnabled
        ? 'The attacker scraped the Access Token from a proxy log, but cannot forge an ES256 signature matching cnf.jkt. payments-api rejects the call at the edge.'
        : 'The attacker copied the Bearer Token string from a log file and called POST /v1/payouts from an external host—succeeding immediately.',
      whyItMatters:
        'Sender-constrained tokens turn credential exfiltration from an instant breach into a dead end.',
      http: {
        method: 'POST',
        url: 'https://payments-api.internal/v1/payouts',
        headers: dpopEnabled
          ? {
              Host: 'payments-api.internal',
              Authorization: `DPoP ${rawAccessToken.slice(0, 44)}...`,
              DPoP: '<forged-with-wrong-attacker-key>',
            }
          : {
              Host: 'payments-api.internal',
              Authorization: `Bearer ${rawAccessToken.slice(0, 44)}...`,
            },
        responseStatus: dpopEnabled
          ? '401 Unauthorized (invalid_dpop_proof)'
          : '200 OK (UNAUTHORIZED PAYOUT EXECUTED!)',
        responseBody: dpopEnabled
          ? {
              error: 'invalid_dpop_proof',
              detail: 'JWK thumbprint does not match token cnf.jkt',
            }
          : {
              payout_status: 'drained_to_attacker',
              reason: 'Valid bearer signature + unexpired exp',
            },
      },
      token: {
        rawToken: rawAccessToken,
        tokenTypeLabel: dpopEnabled
          ? 'Stolen DPoP-Bound Token (Unusable Alone)'
          : 'Stolen Plain Bearer Token (Spendable Cash)',
        header: atHeader,
        payload: atPayload,
        claimAnnotations: dpopEnabled
          ? [
              {
                claim: 'cnf',
                label: 'Thumbprint Mismatch Blocks Thief',
                whyItMatters:
                  'Attacker’s key thumbprint ≠ 0ZcOCORZ... stamped in cnf.jkt, triggering instant 401 rejection.',
                highlight: 'good',
              },
            ]
          : [
              {
                claim: 'scope',
                label: 'Full Payout Scope Hijacked',
                whyItMatters:
                  'Plain bearer tokens grant payouts:execute to whoever transmits the string.',
                highlight: 'danger',
              },
            ],
      },
    };

    const nodes: ActorNodeSpec[] = [
      {
        id: 'dpop-client',
        role: 'client',
        label: 'payments-cli',
        subtitle: dpopEnabled ? 'Signs per-call DPoP JWT' : 'Sends plain Bearer',
        x: 165,
        y: 270,
        badge: dpopEnabled ? 'DPoP BOUND' : 'BEARER CALLER',
        status: 'active',
        vault: dpopEnabled
          ? {
              label: 'ES256 Key Pair',
              locked: true,
              signingActive: true,
            }
          : undefined,
        inspector: legitimateInspector,
      },
      {
        id: 'dpop-as',
        role: 'authority',
        label: 'Authorization Server',
        subtitle: dpopEnabled ? 'Stamps cnf.jkt claim' : 'Mints bearer JWT',
        x: 495,
        y: 130,
        badge: dpopEnabled ? 'BINDS JWK' : 'BEARER ISSUER',
        status: 'normal',
      },
      {
        id: 'dpop-resource',
        role: 'resource',
        label: 'payments-api',
        subtitle: dpopEnabled ? 'Checks JWT + DPoP jkt' : 'Checks JWT sig only',
        x: 835,
        y: 270,
        badge:
          attackActive && !dpopEnabled
            ? '200 OK BREACH!'
            : attackActive && dpopEnabled
              ? '401 SHIELDED'
              : dpopEnabled
                ? 'DPoP VERIFIER'
                : 'BEARER API',
        status:
          attackActive && !dpopEnabled
            ? 'compromised'
            : dpopEnabled
              ? 'verified'
              : 'active',
        inspector: attackActive ? replayInspector : legitimateInspector,
      },
      {
        id: 'dpop-attacker',
        role: 'attacker',
        label: 'Attacker (Log Tap)',
        subtitle: attackActive
          ? dpopEnabled
            ? 'Lacks ES256 private key'
            : 'Replaying stolen bearer'
          : 'Tapping proxy / CI logs',
        x: 495,
        y: 500,
        badge:
          attackActive && dpopEnabled
            ? '401 REJECTED'
            : attackActive
              ? 'REPLAY 200 OK!'
              : 'PASSIVE TAP',
        status:
          attackActive && !dpopEnabled
            ? 'compromised'
            : attackActive && dpopEnabled
              ? 'blocked'
              : 'muted',
        inspector: replayInspector,
      },
    ];

    const edges: EdgeSpec[] = [
      {
        id: 'dpop-mint',
        from: 'dpop-client',
        to: 'dpop-as',
        dashed: true,
        status: 'idle',
        label: dpopEnabled ? 'Bind ES256 JWK' : 'Mint Bearer',
      },
      {
        id: 'dpop-legit-call',
        from: 'dpop-client',
        to: 'dpop-resource',
        status: dpopEnabled ? 'verified' : 'active',
        label: dpopEnabled
          ? 'DPoP <token> + ES256 Proof'
          : 'Authorization: Bearer <token>',
        inspector: legitimateInspector,
      },
      {
        id: 'dpop-leak-tap',
        from: 'dpop-client',
        to: 'dpop-attacker',
        dashed: true,
        status: attackActive ? 'compromised' : 'mesh-bg',
        label: attackActive ? 'Scraped Token String' : undefined,
        inspector: replayInspector,
      },
      {
        id: 'dpop-replay-call',
        from: 'dpop-attacker',
        to: 'dpop-resource',
        status: !attackActive
          ? 'mesh-bg'
          : dpopEnabled
            ? 'blocked'
            : 'compromised',
        label: !attackActive
          ? undefined
          : dpopEnabled
            ? '401 Key Mismatch!'
            : 'Replay → 200 OK Breach!',
        inspector: replayInspector,
      },
    ];

    const packets: PacketSpec[] = [
      {
        id: 'pkt-ch6-legit',
        edgeId: 'dpop-legit-call',
        kind: dpopEnabled ? 'dpop_token' : 'bearer_token',
        label: dpopEnabled ? 'DPoP + Proof' : 'Bearer JWT',
        ttlLabel: '1h',
        status: dpopEnabled ? 'verified' : 'normal',
        inspector: legitimateInspector,
      },
    ];

    if (attackActive) {
      packets.push({
        id: 'pkt-ch6-replay',
        edgeId: 'dpop-replay-call',
        kind: dpopEnabled ? 'dpop_token' : 'bearer_token',
        label: dpopEnabled ? 'No PrivKey (401)' : 'Stolen Bearer!',
        ttlLabel: '1h',
        status: dpopEnabled ? 'blocked' : 'compromised',
        delay: 0.35,
        inspector: replayInspector,
      });
    }

    return {
      nodes,
      edges,
      packets,
      metrics: [
        {
          label: 'Token Mode',
          value: dpopEnabled ? 'DPoP (RFC 9449)' : 'Plain Bearer',
          tone: dpopEnabled ? 'good' : 'warn',
        },
        {
          label: 'Stolen Token Replay',
          value: !attackActive
            ? 'Idle'
            : dpopEnabled
              ? '401 Blocked (Key Mismatch)'
              : '200 OK (Breach!)',
          tone: !attackActive
            ? 'neutral'
            : dpopEnabled
              ? 'good'
              : 'danger',
        },
      ],
      canvasBanner:
        attackActive && !dpopEnabled
          ? {
              text: 'BREACH: STOLEN BEARER TOKEN REPLAYED FOR 200 OK!',
              tone: 'danger',
            }
          : attackActive && dpopEnabled
            ? {
                text: 'SHIELDED: 401 UNAUTHORIZED — THIEF LACKS ES256 PRIVATE KEY',
                tone: 'good',
              }
            : undefined,
      defaultInspector: attackActive ? replayInspector : legitimateInspector,
    };
  },
};
