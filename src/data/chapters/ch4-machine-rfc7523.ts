import type {
  ActorNodeSpec,
  ChapterDefinition,
  EdgeSpec,
  InspectorTargetData,
  PacketSpec,
  ResolvedScene,
} from '../../lib/sceneTypes';
import { buildSimulatedJwt } from '../../lib/tokenGenerator';

export interface Ch4State extends Record<string, unknown> {
  directJwtAntiPattern: boolean;
}

export const ch4MachineRfc7523: ChapterDefinition<Ch4State> = {
  id: 'ch4-machine-rfc7523',
  number: 4,
  shortTitle: 'RFC 7523 M2M',
  title: 'Machine-to-Machine & Asymmetric Proof (RFC 7523)',
  subtitle:
    'Proving machine identity with vaulted private keys instead of shared client secrets.',
  track: 'machine-identity',
  trackLabel: 'Machine Identity • Asymmetric Proof',
  implemented: true,
  initialState: {
    directJwtAntiPattern: false,
  },
  steps: [
    {
      id: 'ch4-step-1',
      title: '1. Sign 60s Assertion Locally (Private Key Stays Vaulted)',
      explanation:
        'With no human to click Approve, billing-engine signs a 60-second JWT assertion locally using its RSA .pem private key. The private key never crosses the wire.',
      architectNote:
        'Compare this with classic client_secret: an Authorization Server breach cannot leak private keys because the AS only stores the client’s public key.',
    },
    {
      id: 'ch4-step-2',
      title: '2. POST jwt-bearer Assertion to /oauth/token',
      explanation:
        'billing-engine sends the signed assertion (iss = sub = svc_billing, aud = AS token endpoint, jti) to /oauth/token over TLS 1.3.',
      architectNote:
        'Why no Kerberos-style symmetric session key handshake? TLS 1.3 (ECDHE + AES-GCM) already encrypts the transport channel symmetrically.',
    },
    {
      id: 'ch4-step-3',
      title: '3. Signature Verify, Central Policy & Minting',
      explanation:
        'The Authorization Server verifies the RSA signature, checks central revocation & policy rules, and mints a 1-hour Access Token signed by the AS key.',
      architectNote:
        'The client proves WHO it is (authentication); only the central Authorization Server decides WHAT scopes to grant (authorization).',
    },
    {
      id: 'ch4-step-4',
      title: '4. Call Microservices with AS-Minted Access Token',
      explanation:
        'billing-engine calls ledger-api, tax-engine, and audit-stream. Every microservice verifies only 1 Authorization Server JWKS key—zero client key syncing.',
      architectNote:
        'Toggle "Why Not Send Client JWT Directly to APIs?" below to see the 3 architectural failures of skipping the token exchange.',
    },
  ],
  controls: [
    {
      id: 'directJwtAntiPattern',
      type: 'toggle',
      label: 'Why Not Send Client JWT Directly to Every API?',
      activeLabel: 'Direct Client-JWT Mode Active (Restore RFC 7523)',
      variant: 'danger',
    },
  ],
  onStepEnter: (_stepIndex, prev) => ({
    ...prev,
    directJwtAntiPattern: false,
  }),
  resolveScene: (state, stepIndex): ResolvedScene => {
    const directMode = Boolean(state.directJwtAntiPattern);

    const assertionHeader = {
      alg: 'RS256',
      typ: 'JWT',
      kid: 'svc-billing-rsa-01',
    };
    const assertionPayload = {
      iss: 'svc_billing',
      sub: 'svc_billing',
      aud: 'https://auth.acme.internal/oauth/token',
      jti: 'assert_4d89a01f2c',
      iat: 1775600000,
      exp: 1775600060,
    };
    const rawAssertion = buildSimulatedJwt(
      assertionHeader,
      assertionPayload,
      'client-pem'
    );

    const mintedHeader = {
      alg: 'RS256',
      typ: 'at+jwt',
      kid: 'as-root-2026',
    };
    const mintedPayload = {
      iss: 'https://auth.acme.internal',
      sub: 'svc_billing',
      aud: ['https://ledger-api.internal', 'https://tax-engine.internal'],
      scope: 'ledger:write tax:calculate',
      iat: 1775600000,
      exp: 1775603600,
    };
    const rawMinted = buildSimulatedJwt(mintedHeader, mintedPayload, 'as-root');

    const assertionInspector: InspectorTargetData = {
      id: 'ch4-client-assertion',
      kind: 'packet',
      rfc: 'RFC 7523 §2.2',
      title: 'Signed Client Assertion JWT (60s Proof of Identity)',
      subtitle: 'Signed by svc_billing .pem • Consumed ONLY by /oauth/token',
      summary:
        'A short-lived asymmetric proof replacing shared client_secret strings. Even if logged in transit, its 60s exp and single-use jti prevent replay.',
      whyItMatters:
        'Eliminates shared secrets from both network traffic and the Authorization Server’s database.',
      http: {
        method: 'POST',
        url: 'https://auth.acme.internal/oauth/token',
        headers: {
          Host: 'auth.acme.internal',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `grant_type=client_credentials&client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer&client_assertion=${rawAssertion.slice(0, 42)}...`,
        responseStatus: '200 OK',
        responseBody: {
          access_token: `${rawMinted.slice(0, 38)}...`,
          token_type: 'Bearer',
          expires_in: 3600,
        },
      },
      token: {
        rawToken: rawAssertion,
        tokenTypeLabel: 'RFC 7523 Client Assertion (RS256)',
        header: assertionHeader,
        payload: assertionPayload,
        claimAnnotations: [
          {
            claim: 'iss',
            label: 'Client Self-Signed Issuer',
            whyItMatters:
              'In a client assertion, iss and sub both equal the machine’s client_id (svc_billing).',
            highlight: 'good',
          },
          {
            claim: 'aud',
            label: 'Locked to AS Token Endpoint',
            whyItMatters:
              'Strictly names https://auth.acme.internal/oauth/token so no other service accepts this assertion.',
            highlight: 'good',
          },
          {
            claim: 'jti',
            label: 'Unique Nonce Against Replay',
            whyItMatters:
              'Allows the Authorization Server to reject duplicate replays within the 60-second window.',
            highlight: 'good',
          },
        ],
      },
    };

    const mintedInspector: InspectorTargetData = {
      id: 'ch4-minted-at',
      kind: 'packet',
      rfc: 'RFC 9068',
      title: 'AS-Minted Access Token (Central Policy Enforced)',
      subtitle: 'Signed by Authorization Server • Trusted by all M microservices',
      summary:
        'After verifying svc_billing’s identity and checking policy, the Authorization Server issues an Access Token carrying centrally approved scopes.',
      whyItMatters:
        'Microservices only need 1 public JWKS endpoint from the Authorization Server—never 50,000 client public keys.',
      http: {
        method: 'POST',
        url: 'https://ledger-api.internal/v1/entries',
        headers: {
          Host: 'ledger-api.internal',
          Authorization: `Bearer ${rawMinted}`,
        },
        responseStatus: '200 OK',
      },
      token: {
        rawToken: rawMinted,
        tokenTypeLabel: 'Authorization Server Access Token (RS256)',
        header: mintedHeader,
        payload: mintedPayload,
        claimAnnotations: [
          {
            claim: 'iss',
            label: 'Single Root of Trust',
            whyItMatters:
              'Every microservice verifies iss == auth.acme.internal instead of maintaining per-caller public keys.',
            highlight: 'good',
          },
          {
            claim: 'scope',
            label: 'Centrally Granted Permissions',
            whyItMatters:
              'Determined by the Authorization Server’s policy engine—never self-asserted by the client.',
            highlight: 'good',
          },
        ],
      },
    };

    const services = [
      { id: 'svc-ledger', name: 'ledger-api', y: 215 },
      { id: 'svc-tax', name: 'tax-engine', y: 365 },
      { id: 'svc-audit', name: 'audit-stream', y: 515 },
    ];

    const nodes: ActorNodeSpec[] = [
      {
        id: 'm2m-client',
        role: 'client',
        label: 'billing-engine',
        subtitle: 'client_id: svc_billing',
        x: 165,
        y: 365,
        badge: directMode ? 'SELF-SCOPED!' : 'ASYMMETRIC M2M',
        status: directMode ? 'compromised' : 'active',
        vault: {
          label: 'RSA .pem Key',
          locked: true,
          signingActive: directMode || stepIndex <= 1,
        },
        inspector: {
          id: 'ch4-node-client',
          kind: 'node',
          title: 'Machine Workload: billing-engine',
          subtitle: 'Holds non-exportable RSA private key in local vault/HSM',
          summary:
            'Signs short-lived JWT assertions in memory. Its private .pem key never leaves the workload boundary.',
          whyItMatters:
            'Unlike static API keys or client_secrets, proving possession of a private key leaks zero reusable secret material on the wire.',
        },
      },
      {
        id: 'auth-server',
        role: 'authority',
        label: 'Authorization Server',
        subtitle: 'PubKeys + Policy DB',
        x: 495,
        y: 145,
        badge: directMode ? 'BYPASSED!' : 'POLICY + JWKS',
        status: directMode ? 'muted' : stepIndex <= 2 ? 'active' : 'normal',
        vault: {
          label: 'AS Signing Key',
          locked: true,
          signingActive: !directMode && stepIndex === 2,
        },
        inspector: {
          id: 'ch4-node-as',
          kind: 'node',
          rfc: 'RFC 7523',
          title: 'Authorization Server (Public Key Registry + Policy)',
          subtitle: 'Maps 50,000 client public keys → 1 signing authority',
          summary:
            'Stores public keys for all machine workloads, enforces central revocation/RBAC policy, and mints tokens verifiable via 1 JWKS key.',
          whyItMatters:
            'Acts as the single choke point where a compromised machine’s public key can be revoked immediately.',
        },
      },
      ...services.map((svc, idx) => ({
        id: svc.id,
        role: 'resource' as const,
        label: svc.name,
        subtitle: directMode ? '50k client pubkeys!' : 'trusts 1 AS JWKS key',
        x: 840,
        y: svc.y,
        badge: directMode ? '50k KEYS DB!' : '1 JWKS',
        status: directMode
          ? ('compromised' as const)
          : stepIndex === 3 && idx < 2
            ? ('verified' as const)
            : ('normal' as const),
        inspector: {
          id: `ch4-node-${svc.id}`,
          kind: 'node' as const,
          title: `Microservice: ${svc.name}`,
          subtitle: directMode
            ? 'FAILURE: Must sync 50,000 client public keys & ACLs locally'
            : 'Stateless JWKS verifier trusting only auth.acme.internal',
          summary: directMode
            ? `Without an Authorization Server, ${svc.name} must distribute and rotate 50,000 caller public keys and evaluate caller permissions itself.`
            : `${svc.name} validates incoming Access Tokens offline against the Authorization Server’s single JWKS endpoint.`,
          whyItMatters:
            'Keeping N client public keys out of M microservices preserves the N + M Trust Triangle.',
        },
      })),
    ];

    if (directMode) {
      const selfMintedPayload = {
        iss: 'svc_billing',
        sub: 'svc_billing',
        aud: 'https://ledger-api.internal',
        scope: 'admin:* ledger:drop_tables',
        exp: 1999999999,
      };
      const rawDirect = buildSimulatedJwt(
        assertionHeader,
        selfMintedPayload,
        'rogue-self'
      );

      const directFailureInspector: InspectorTargetData = {
        id: 'ch4-direct-jwt-failure',
        kind: 'packet',
        title: 'Anti-Pattern: Direct Client-Signed JWT to Microservices',
        subtitle: '3 architectural failures when skipping /oauth/token exchange',
        summary:
          '(1) Key Distribution N×M: Every microservice must sync 50,000 client public keys. (2) Self-Asserted AuthZ: A client cannot declare its own scopes! (3) No Central Revocation: No single token choke point.',
        whyItMatters:
          'A client-signed JWT only proves authentication (who holds the key)—you still need a Central Authority to evaluate policy and sign authorization claims.',
        http: {
          method: 'DELETE',
          url: 'https://ledger-api.internal/v1/tables',
          headers: {
            Authorization: `Bearer ${rawDirect}`,
          },
          responseStatus: '403 / Architectural Breakdown',
          responseBody: {
            failure_1_key_sync: 'Microservice forced to sync 50,000 client JWKS',
            failure_2_self_authz: 'Caller wrote scope="admin:*" in its own JWT',
            failure_3_revocation: 'Stateless client JWT bypasses central kill-switch',
          },
        },
        token: {
          rawToken: rawDirect,
          tokenTypeLabel: 'Self-Asserted Client JWT (Untrusted Claims)',
          header: assertionHeader,
          payload: selfMintedPayload,
          claimAnnotations: [
            {
              claim: 'scope',
              label: 'Caller Wrote Its Own Permissions!',
              whyItMatters:
                'Never trust permission claims inside a token signed by the caller itself—only trust scopes signed by the Authorization Server.',
              highlight: 'danger',
            },
            {
              claim: 'iss',
              label: 'N × M Public Key Distribution',
              whyItMatters:
                'Every downstream API would have to know svc_billing’s public key and local ACL mapping.',
              highlight: 'danger',
            },
          ],
        },
      };

      const edges: EdgeSpec[] = services.map((svc, idx) => ({
        id: `direct-jwt-${svc.id}`,
        from: 'm2m-client',
        to: svc.id,
        curveOffset: idx === 0 ? 55 : 0,
        status: 'compromised',
        label:
          svc.id === 'svc-tax'
            ? 'Direct Client JWT (N×M Keys + Self-AuthZ!)'
            : undefined,
        inspector: directFailureInspector,
      }));

      const packets: PacketSpec[] = services.map((svc, idx) => ({
        id: `pkt-direct-${svc.id}`,
        edgeId: `direct-jwt-${svc.id}`,
        kind: 'jwt_assertion',
        label: 'Self-Signed JWT',
        status: 'compromised',
        delay: idx * 0.28,
        inspector: directFailureInspector,
      }));

      return {
        nodes,
        edges,
        packets,
        metrics: [
          {
            label: 'Key Sync Burden',
            value: '50,000 × M APIs',
            tone: 'danger',
          },
          {
            label: 'Policy Authority',
            value: 'Caller Self-Asserted!',
            tone: 'danger',
          },
        ],
        canvasBanner: {
          text: '3 FAILURES: N×M KEY SYNC • SELF-ASSERTED SCOPES • NO CENTRAL REVOCATION',
          tone: 'danger',
        },
        defaultInspector: directFailureInspector,
      };
    }

    // Normal RFC 7523 Flow
    const edges: EdgeSpec[] = [
      {
        id: 'rfc7523-assert',
        from: 'm2m-client',
        to: 'auth-server',
        curveOffset: -28,
        status: stepIndex <= 1 ? 'active' : 'idle',
        label: stepIndex <= 1 ? '1. jwt-bearer (60s)' : undefined,
        inspector: assertionInspector,
      },
      {
        id: 'rfc7523-mint',
        from: 'auth-server',
        to: 'm2m-client',
        curveOffset: 42,
        status: stepIndex === 2 ? 'verified' : 'idle',
        label: stepIndex === 2 ? '2. AS Access JWT (1h)' : undefined,
        inspector: mintedInspector,
      },
      ...services.map((svc, idx) => ({
        id: `rfc7523-call-${svc.id}`,
        from: 'm2m-client',
        to: svc.id,
        curveOffset: idx === 0 ? 55 : 0,
        status:
          stepIndex === 3 && idx < 2
            ? ('verified' as const)
            : ('mesh-bg' as const),
        label:
          stepIndex === 3 && idx === 1
            ? '3. Bearer <AS Access JWT> over TLS'
            : undefined,
        inspector: mintedInspector,
      })),
    ];

    const packets: PacketSpec[] = [];
    if (stepIndex <= 1) {
      packets.push({
        id: 'pkt-7523-assertion',
        edgeId: 'rfc7523-assert',
        kind: 'jwt_assertion',
        label: 'Signed Assertion',
        ttlLabel: '60s',
        ttlProgress: 0.4,
        inspector: assertionInspector,
      });
    } else if (stepIndex === 2) {
      packets.push({
        id: 'pkt-7523-minted',
        edgeId: 'rfc7523-mint',
        kind: 'bearer_token',
        label: 'AS Access JWT',
        ttlLabel: '1h',
        ttlProgress: 0.9,
        status: 'verified',
        inspector: mintedInspector,
      });
    } else {
      packets.push({
        id: 'pkt-7523-call-0',
        edgeId: 'rfc7523-call-svc-ledger',
        kind: 'bearer_token',
        label: 'AS Access JWT',
        ttlLabel: '1h',
        status: 'verified',
        delay: 0,
        inspector: mintedInspector,
      });
      packets.push({
        id: 'pkt-7523-call-1',
        edgeId: 'rfc7523-call-svc-tax',
        kind: 'bearer_token',
        label: 'AS Access JWT',
        ttlLabel: '1h',
        status: 'verified',
        delay: 0.42,
        inspector: mintedInspector,
      });
    }

    return {
      nodes,
      edges,
      packets,
      metrics: [
        {
          label: 'Shared Secrets on Wire',
          value: '0 (Asymmetric)',
          tone: 'good',
        },
        {
          label: 'Assertion TTL',
          value: '60s + jti',
          tone: 'accent',
        },
        {
          label: 'Keys per Microservice',
          value: '1 AS JWKS',
          tone: 'good',
        },
      ],
      defaultInspector:
        stepIndex <= 1 ? assertionInspector : mintedInspector,
    };
  },
};
