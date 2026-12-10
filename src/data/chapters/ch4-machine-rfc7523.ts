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

export type Ch4TargetApi = 'ledger' | 'tax' | 'audit';

export interface Ch4State extends Record<string, unknown> {
  targetApi: Ch4TargetApi;
  directJwtAntiPattern: boolean;
}

export const ch4MachineRfc7523: ChapterDefinition<Ch4State> = {
  id: 'ch4-machine-rfc7523',
  number: 4,
  shortTitle: 'RFC 7523 M2M',
  learnerQuestion: 'How does a service prove who it is?',
  technicalSubtitle: 'Signed client assertions · RFC 7523',
  timelineLabel: 'RFC 7523 · 2015',
  timelineSourceUrl: 'https://datatracker.ietf.org/doc/html/rfc7523#section-2',
  timelineSourceLabel: 'RFC 7523 §2',
  pathGroup: 'core',
  title: 'How does a service prove who it is?',
  subtitle:
    'Register a public key once with the Authorization Server, sign short-lived client assertions locally, and keep private keys home.',
  track: 'machine-identity',
  trackLabel: 'Machine Identity · Asymmetric Proof',
  implemented: true,
  initialState: {
    targetApi: 'ledger',
    directJwtAntiPattern: false,
  },
  steps: [
    {
      id: 'ch4-beat-1',
      title: 'How does the Authorization Server trust Billing’s key?',
      explanation:
        'Before Billing signs anything, its team locks an RSA private key inside Billing’s vault and registers ONLY its public key with the Authorization Server—never with downstream APIs.',
      primaryActionLabel: 'Register public key',
      startStill: true,
      visibleControlIds: [],
      audioSrc: '/audio/ch4-b1.mp3',
      cues: [
        {
          id: 'ch4-b1-c1',
          text: 'When no human is at a browser, a background service like Billing still needs to prove who it is.',
          highlightNodes: ['m2m-client'],
          durationMs: 5000,
        },
        {
          id: 'ch4-b1-c2',
          text: 'Before Billing signs anything, its team generates a key pair, locks the private key inside Billing’s vault, and registers only the public key with the Authorization Server.',
          highlightNodes: ['m2m-client', 'auth-server'],
          highlightEdges: ['rfc7523-pubkey-reg'],
          durationMs: 8500,
        },
        {
          id: 'ch4-b1-c3',
          text: 'Downstream APIs like Ledger, Tax, and Audit never receive Billing’s public key.',
          highlightNodes: ['svc-ledger', 'svc-tax', 'svc-audit'],
          durationMs: 5000,
        },
      ],
    },
    {
      id: 'ch4-beat-2',
      title: 'Which system should receive Billing’s signed proof?',
      explanation:
        'Billing signs a 60s client assertion (RFC 7523 §2.2) with its private .pem key',
      postRevealExplanation:
        'Authorization Server · Billing authenticates at /oauth/token so microservices never sync caller public keys or trust self-asserted scopes.',
      prediction: {
        id: 'ch4-pred-assertion-target',
        prompt: '',
        options: [
          {
            id: 'auth-server',
            label: 'Authorization Server',
            isCorrect: true,
            feedback:
              'The client assertion (RFC 7523 §2.2) authenticates Billing at /oauth/token; Ledger API later receives an Authorization Server–minted access token instead.',
          },
          {
            id: 'ledger-api',
            label: 'Ledger API directly',
            isCorrect: false,
            feedback:
              'Ledger API does not hold Billing’s public key and cannot let Billing declare its own permissions. Send the client assertion to the Authorization Server first.',
          },
        ],
        skipLabel: 'Skip',
      },
      teachingNote:
        'Two jobs of RFC 7523: here Billing uses a JWT as a client assertion (§2.2) for client authentication with client_credentials. In Chapter 7, an agent uses a JWT as an authorization grant (§2.1).',
      inspectButtonLabel: 'Inspect client assertion',
      visibleControlIds: [],
      audioSrc: '/audio/ch4-b2.mp3',
      revealAudioSrc: '/audio/ch4-b2-reveal.mp3',
      cues: [
        {
          id: 'ch4-b2-c1',
          text: 'Now Billing signs a sixty-second client assertion JWT with its private key to prove its identity.',
          highlightNodes: ['m2m-client'],
          durationMs: 5500,
        },
        {
          id: 'ch4-b2-c2',
          text: 'Which system should receive that self-signed proof?',
          highlightNodes: ['auth-server', 'svc-ledger'],
          durationMs: 3500,
        },
      ],
      revealCues: [
        {
          id: 'ch4-b2-r1',
          text: 'The Authorization Server. Billing’s signed client assertion authenticates Billing at the token endpoint.',
          highlightNodes: ['auth-server'],
          highlightEdges: ['rfc7523-assert'],
          durationMs: 6000,
        },
        {
          id: 'ch4-b2-r2',
          text: 'Sending self-signed proofs directly to microservices would force every API to sync thousands of caller public keys and leave no central place to grant permissions.',
          highlightNodes: ['svc-ledger', 'svc-tax', 'svc-audit'],
          durationMs: 8500,
        },
      ],
    },
    {
      id: 'ch4-beat-3',
      title: 'The Authorization Server issues a scoped access token',
      explanation:
        'The Authorization Server verifies Billing’s assertion with its registered public key, checks central policy, and signs a 1-hour access token whose aud lists Ledger API and Tax Engine (not Audit Stream).',
      inspectButtonLabel: 'Inspect minted token',
      visibleControlIds: [],
      architectNote:
        'TLS 1.3 already encrypts the wire symmetrically (ECDHE + AES-GCM), so the application layer skips Kerberos-style custom symmetric session keys.',
      audioSrc: '/audio/ch4-b3.mp3',
      cues: [
        {
          id: 'ch4-b3-c1',
          text: 'The Authorization Server verifies Billing’s signature against its registered public key, checks central policy, and signs a one-hour access token.',
          highlightNodes: ['auth-server'],
          highlightEdges: ['rfc7523-mint'],
          durationMs: 8000,
        },
        {
          id: 'ch4-b3-c2',
          text: 'Notice the audience claim: this token names Ledger API and Tax Engine—not Audit Stream.',
          highlightNodes: ['svc-ledger', 'svc-tax', 'svc-audit'],
          durationMs: 6000,
        },
      ],
    },
    {
      id: 'ch4-beat-4',
      title: 'Ledger and Tax allow the token; Audit refuses it',
      explanation:
        'Every downstream microservice trusts the same single Authorization Server JWKS. Ledger and Tax are in aud (200 Allowed); Audit Stream is not in aud (401 Refused).',
      tryItPrompt:
        'Switch which downstream API Billing calls to inspect the exact audience decision.',
      inspectButtonLabel: 'Inspect API check',
      inspectDefaultTab: 'credential',
      visibleControlIds: ['targetApi'],
      audioSrc: '/audio/ch4-b4.mp3',
      cues: [
        {
          id: 'ch4-b4-c1',
          text: 'Billing calls downstream APIs with the Authorization Server’s access token over TLS.',
          highlightNodes: ['m2m-client'],
          durationMs: 5000,
        },
        {
          id: 'ch4-b4-c2',
          text: 'Ledger and Tax both accept it. Audit Stream verifies the same issuer signature, sees it is not in the audience list, and refuses the call with 401.',
          highlightNodes: ['svc-ledger', 'svc-tax', 'svc-audit'],
          durationMs: 8500,
        },
      ],
    },
    {
      id: 'ch4-beat-5',
      title: 'What breaks if Billing sends its own JWT directly to APIs?',
      explanation:
        'Toggle Direct Client-JWT mode to see three architectural breakdowns: N × M public key syncing, caller self-asserted scopes, and no central revocation choke point.',
      inspectButtonLabel: 'Inspect direct JWT',
      visibleControlIds: ['directJwtAntiPattern'],
      audioSrc: '/audio/ch4-b5.mp3',
      cues: [
        {
          id: 'ch4-b5-c1',
          text: 'Compare RFC 7523 token exchange with sending Billing’s own JWT directly to every microservice. Skipping the issuer brings back N-by-M key distribution and self-asserted permissions.',
          highlightNodes: ['m2m-client', 'auth-server'],
          durationMs: 10000,
        },
      ],
    },
  ],
  controls: [
    {
      id: 'targetApi',
      type: 'segmented',
      label: 'Inspect Billing’s call to a downstream microservice',
      options: [
        { value: 'ledger', label: 'Ledger API (200)' },
        { value: 'tax', label: 'Tax Engine (200)' },
        { value: 'audit', label: 'Audit Stream (401)' },
      ],
    },
    {
      id: 'directJwtAntiPattern',
      type: 'toggle',
      label: 'Send Billing’s own JWT directly to APIs',
      activeLabel: 'Direct Client-JWT Mode (Restore RFC 7523)',
      variant: 'danger',
    },
  ],
  onStepEnter: (stepIndex, prev) => ({
    ...prev,
    targetApi: stepIndex === 3 ? prev.targetApi : 'ledger',
    directJwtAntiPattern: false,
  }),
  resolveScene: (state, stepIndex, meta): ResolvedScene => {
    const directMode = stepIndex === 4 && Boolean(state.directJwtAntiPattern);
    const targetApi: Ch4TargetApi =
      state.targetApi === 'tax' || state.targetApi === 'audit'
        ? state.targetApi
        : 'ledger';
    const step2Pending = stepIndex === 1 && !meta?.predictionResolved;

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
    const maskedAssertion = `${rawAssertion.slice(0, 18)}••••${rawAssertion.slice(-10)}`;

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
    const maskedMinted = `${rawMinted.slice(0, 18)}••••${rawMinted.slice(-10)}`;

    const pubkeySetupInspector: InspectorTargetData = {
      id: 'ch4-pubkey-setup',
      kind: 'packet',
      rfc: 'RFC 7523 §2.2 Setup',
      title: 'Out-of-band public key registration',
      subtitle: 'Private key stays in Billing · Public key registered at AS',
      senderLabel: 'Billing Team',
      receiverLabel: 'Authorization Server',
      verdictLabel: 'Public key trusted',
      verdictTone: 'allowed',
      verdictSentence:
        'The Authorization Server stores only Billing’s RSA public key (kid: svc-billing-rsa-01). Billing’s private .pem key never leaves its vault.',
      summary:
        'This one-time registration establishes why the Authorization Server will trust future JWT signatures from Billing.',
      whyItMatters:
        'Even if the Authorization Server’s database leaks, attackers only find public keys—never reusable shared secrets.',
      token: {
        isExampleData: true,
        tokenTypeLabel: 'Registered Client Public Key (JWK · Example Data)',
        opaquePreview: {
          client_id: 'svc_billing',
          kid: 'svc-billing-rsa-01',
          kty: 'RSA',
          private_key_location: 'Locked inside Billing vault (never exported)',
        },
        receiverRecordsLabel: 'Stored by Authorization Server',
        receiverRecords: {
          allowed_grant: 'client_credentials',
          allowed_audiences: ['ledger-api.internal', 'tax-engine.internal'],
        },
      },
    };

    const assertionInspector: InspectorTargetData = {
      id: `ch4-assertion-${step2Pending}`,
      kind: 'packet',
      rfc: 'RFC 7523 §2.2 (Client Authentication)',
      title: 'Signed client assertion JWT (60s)',
      subtitle: 'Client authentication for client_credentials · aud = /oauth/token',
      senderLabel: 'Billing',
      receiverLabel: 'Authorization Server',
      verdictLabel: step2Pending ? 'Awaiting decision' : '200 · Authenticated',
      verdictTone: step2Pending ? 'pending' : 'allowed',
      verdictSentence: step2Pending
        ? 'Billing signed a 60-second client assertion with its private key. Choose which system should receive it.'
        : 'Authorization Server verified Billing’s signature with its registered public key and authenticated the client_credentials request.',
      summary:
        'Replaces shared client_secret strings with a short-lived asymmetric proof. Notice aud is strictly the Authorization Server’s token endpoint.',
      whyItMatters:
        'Distinguish §2.2 client assertion (proving client identity) from §2.1 JWT authorization grant (seen in Chapter 7).',
      askQuestions: [
        {
          question: 'Who issued this?',
          answer: 'Billing self-signed this 60s client assertion locally using its vaulted RSA private key.',
        },
        {
          question: 'Who checks it?',
          answer: 'Only the Authorization Server at /oauth/token—using Billing’s registered public key.',
        },
        {
          question: 'What happens if it expires?',
          answer: 'After 60 seconds (or duplicate jti replay), /oauth/token rejects the assertion.',
        },
      ],
      http: {
        method: 'POST',
        url: 'https://auth.acme.internal/oauth/token',
        headers: {
          Host: 'auth.acme.internal',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `grant_type=client_credentials&client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer&client_assertion=${maskedAssertion}`,
        responseStatus: '200 OK',
        responseBody: {
          access_token: maskedMinted,
          token_type: 'Bearer',
          expires_in: 3600,
        },
        transportNote: 'Simulated application-layer HTTP over TLS (example data).',
      },
      token: {
        rawToken: rawAssertion,
        maskedToken: maskedAssertion,
        isExampleData: true,
        tokenTypeLabel: 'RFC 7523 §2.2 Client Assertion (RS256 · Example Data)',
        header: assertionHeader,
        payload: assertionPayload,
        claimAnnotations: [
          {
            claim: 'aud',
            label: 'Locked to /oauth/token',
            whyItMatters: 'Only the Authorization Server token endpoint accepts this assertion.',
            highlight: 'good',
          },
          {
            claim: 'jti',
            label: 'Single-use nonce',
            whyItMatters: 'Prevents replay within the 60-second lifetime.',
            highlight: 'good',
          },
        ],
      },
    };

    const targetMeta =
      targetApi === 'audit'
        ? { name: 'Audit Stream', host: 'audit-stream.internal', allowed: false }
        : targetApi === 'tax'
          ? { name: 'Tax Engine', host: 'tax-engine.internal', allowed: true }
          : { name: 'Ledger API', host: 'ledger-api.internal', allowed: true };

    const apiChecks: VerificationCheckItem[] = [
      {
        id: 'c4-sig',
        label: '1. Verify Authorization Server JWKS signature',
        detail: 'Valid RS256 signature from https://auth.acme.internal.',
        status: 'pass',
      },
      {
        id: 'c4-aud',
        label: '2. Check intended audience (aud)',
        detail: targetMeta.allowed
          ? `Found https://${targetMeta.host} in aud list.`
          : 'FAILED: aud lists ledger-api and tax-engine only — audit-stream is excluded.',
        status: targetMeta.allowed ? 'pass' : 'fail',
      },
      {
        id: 'c4-exp',
        label: '3. Check expiry (exp) & scope',
        detail: 'Unexpired 1-hour token.',
        status: 'pass',
      },
    ];

    const apiCallInspector: InspectorTargetData = {
      id: `ch4-api-${targetApi}`,
      kind: 'packet',
      rfc: 'RFC 9068 §4',
      title: targetMeta.allowed
        ? `${targetMeta.name} accepted AS-minted token`
        : 'Audit Stream refused token (401 · not in aud)',
      subtitle: 'Microservice verifies Authorization Server JWKS + aud claim',
      senderLabel: 'Billing',
      receiverLabel: targetMeta.name,
      verdictLabel: targetMeta.allowed ? '200 · Allowed' : '401 · Refused',
      verdictTone: targetMeta.allowed ? 'allowed' : 'refused',
      verdictSentence: targetMeta.allowed
        ? `200 · ${targetMeta.name} verified the Authorization Server’s signature and confirmed its URI is in aud.`
        : '401 · Audit Stream refused the token because aud lists only ledger-api and tax-engine.',
      summary:
        'Downstream APIs hold zero Billing public keys. They trust 1 Authorization Server JWKS and enforce their own audience check.',
      whyItMatters:
        'Aligning aud to explicit target APIs bounds blast radius even when a machine holds a valid AS-signed token.',
      http: {
        method: 'POST',
        url: `https://${targetMeta.host}/v1/events`,
        headers: {
          Host: targetMeta.host,
          Authorization: `Bearer ${rawMinted}`,
        },
        maskedHeaders: {
          Host: targetMeta.host,
          Authorization: `Bearer ${maskedMinted}`,
        },
        responseStatus: targetMeta.allowed
          ? '200 OK'
          : '401 Unauthorized (invalid_audience)',
        transportNote: 'Simulated application-layer HTTP over TLS (example data).',
      },
      token: {
        rawToken: rawMinted,
        maskedToken: maskedMinted,
        isExampleData: true,
        tokenTypeLabel: 'AS-Minted Access Token (at+jwt · Example Data)',
        header: mintedHeader,
        payload: mintedPayload,
        verificationChecks: apiChecks,
        receiverRecordsLabel: `Trusted Issuer Config Stored by ${targetMeta.name}`,
        receiverRecords: {
          trusted_issuer: 'https://auth.acme.internal',
          expected_audience: `https://${targetMeta.host}`,
          billing_public_key_stored_here: false,
        },
      },
    };

    const services = [
      { id: 'svc-ledger', key: 'ledger' as const, name: 'Ledger API', y: 215 },
      { id: 'svc-tax', key: 'tax' as const, name: 'Tax Engine', y: 365 },
      { id: 'svc-audit', key: 'audit' as const, name: 'Audit Stream', y: 515 },
    ];

    const nodes: ActorNodeSpec[] = [
      {
        id: 'm2m-client',
        role: 'client',
        label: 'Billing',
        subtitle: 'client_id: svc_billing',
        x: 165,
        y: 365,
        badge: directMode ? 'SELF-SCOPED!' : 'ASYMMETRIC',
        status: directMode ? 'compromised' : 'active',
        vault: {
          label: 'RSA .pem Key',
          locked: true,
          signingActive: directMode || stepIndex === 1,
        },
        inspector: stepIndex === 0 ? pubkeySetupInspector : assertionInspector,
      },
      {
        id: 'auth-server',
        role: 'authority',
        label: 'Authorization Server',
        subtitle: 'PubKeys + Policy DB',
        x: 495,
        y: 145,
        badge: directMode
          ? 'BYPASSED'
          : stepIndex === 0
            ? 'KEY REGISTERED'
            : 'POLICY + JWKS',
        status: directMode
          ? 'muted'
          : stepIndex <= 2
            ? 'active'
            : 'normal',
        vault: {
          label: 'AS Signing Key',
          locked: true,
          signingActive: !directMode && stepIndex === 2,
        },
        inspector: stepIndex === 0 ? pubkeySetupInspector : assertionInspector,
      },
      ...services.map((svc) => {
        const isAudit = svc.key === 'audit';
        const isStep4 = stepIndex === 3;
        return {
          id: svc.id,
          role: 'resource' as const,
          label: svc.name,
          subtitle: directMode
            ? '50k client pubkeys!'
            : 'Trusts 1 AS JWKS key',
          x: 840,
          y: svc.y,
          badge: directMode
            ? '50k KEYS DB!'
            : isStep4
              ? isAudit
                ? '401 · NOT IN AUD'
                : '200 · ALLOWED'
              : '1 AS JWKS',
          status: directMode
            ? ('compromised' as const)
            : isStep4
              ? isAudit
                ? ('blocked' as const)
                : ('verified' as const)
              : ('normal' as const),
          inspector: apiCallInspector,
        };
      }),
    ];

    if (directMode) {
      const selfPayload = {
        iss: 'svc_billing',
        sub: 'svc_billing',
        aud: 'https://ledger-api.internal',
        scope: 'admin:* ledger:drop_tables',
      };
      const rawSelf = buildSimulatedJwt(assertionHeader, selfPayload, 'self');
      const directInspector: InspectorTargetData = {
        id: 'ch4-direct-anti',
        kind: 'packet',
        title: 'Anti-pattern: Direct client-signed JWT to every API',
        subtitle: 'N × M key sync · Self-asserted scopes · No central revocation',
        senderLabel: 'Billing',
        receiverLabel: 'All Microservices',
        verdictLabel: 'Architectural breakdown',
        verdictTone: 'compromised',
        verdictSentence:
          'Skipping /oauth/token forces every microservice to sync caller public keys, lets callers write their own scopes, and removes central revocation.',
        summary:
          'A client-signed JWT proves authentication only—never let a caller mint its own authorization scopes.',
        whyItMatters:
          'Keeping the Authorization Server in the loop preserves the N + M trust collapse for machine identities.',
        token: {
          rawToken: rawSelf,
          maskedToken: `${rawSelf.slice(0, 18)}••••${rawSelf.slice(-10)}`,
          isExampleData: true,
          tokenTypeLabel: 'Self-Asserted Client JWT (Anti-Pattern)',
          header: assertionHeader,
          payload: selfPayload,
        },
      };

      const edges: EdgeSpec[] = services.map((svc, idx) => ({
        id: `direct-jwt-${svc.id}`,
        from: 'm2m-client',
        to: svc.id,
        curveOffset: idx === 0 ? 55 : 0,
        status: 'compromised',
        label: idx === 1 ? 'Self-signed JWT (N×M keys!)' : undefined,
        inspector: directInspector,
      }));

      return {
        nodes,
        edges,
        packets: [
          {
            id: 'pkt-ch4-direct',
            edgeId: 'direct-jwt-svc-tax',
            kind: 'jwt_assertion',
            label: 'Self-Signed JWT',
            status: 'compromised',
            inspector: directInspector,
          },
        ],
        exchanges: [
          {
            id: 'ex-ch4-direct',
            edgeId: 'direct-jwt-svc-tax',
            sender: 'Billing',
            receiver: 'All APIs',
            operation: 'Direct self-signed JWT',
            verdictLabel: '3 failures',
            verdictTone: 'compromised',
            inspector: directInspector,
          },
        ],
        metrics: [
          { label: 'Key Sync', value: 'N × M Client Keys', tone: 'danger' },
          { label: 'Permissions', value: 'Self-Asserted!', tone: 'danger' },
        ],
        focusedMiniScene: {
          title: 'Direct JWT anti-pattern',
          actors: [
            { label: 'Billing', role: 'client', badge: 'Self-scoped' },
            { label: 'All APIs', role: 'resource', badge: '50k keys' },
          ],
          arrowLabel: 'Bypasses Authorization Server',
          verdictLabel: '3 failures',
          verdictTone: 'compromised',
        },
        defaultInspector: directInspector,
      };
    }

    const edges: EdgeSpec[] = [];
    const packets: PacketSpec[] = [];
    const exchanges: StationaryExchangeRow[] = [];

    if (stepIndex === 0) {
      edges.push({
        id: 'rfc7523-pubkey-reg',
        from: 'm2m-client',
        to: 'auth-server',
        dashed: true,
        status: 'verified',
        label: 'One-time public key registration',
        inspector: pubkeySetupInspector,
      });
      exchanges.push({
        id: 'ex-ch4-setup',
        edgeId: 'rfc7523-pubkey-reg',
        sender: 'Billing',
        receiver: 'Authorization Server',
        operation: 'Register RSA public key',
        verdictLabel: 'Private key stays home',
        verdictTone: 'allowed',
        inspector: pubkeySetupInspector,
      });
    } else if (stepIndex === 1) {
      edges.push({
        id: 'rfc7523-assert',
        from: 'm2m-client',
        to: 'auth-server',
        curveOffset: -24,
        status: step2Pending ? 'active' : 'verified',
        label: step2Pending ? '60s client assertion?' : 'client_assertion (§2.2)',
        inspector: assertionInspector,
      });
      if (step2Pending) {
        edges.push({
          id: 'rfc7523-candidate-ledger',
          from: 'm2m-client',
          to: 'svc-ledger',
          curveOffset: 55,
          dashed: true,
          status: 'idle',
          label: 'Or directly to Ledger?',
        });
      } else {
        packets.push({
          id: 'pkt-ch4-assert',
          edgeId: 'rfc7523-assert',
          kind: 'jwt_assertion',
          label: 'Client Assertion',
          ttlLabel: '60s',
          status: 'verified',
          inspector: assertionInspector,
        });
      }
      exchanges.push({
        id: 'ex-ch4-assert',
        edgeId: 'rfc7523-assert',
        sender: 'Billing',
        receiver: step2Pending ? 'Choose recipient' : 'Authorization Server',
        operation: 'POST /oauth/token (§2.2)',
        verdictLabel: step2Pending ? 'Awaiting decision' : '200 · Authenticated',
        verdictTone: step2Pending ? 'pending' : 'allowed',
        inspector: assertionInspector,
      });
    } else if (stepIndex === 2) {
      edges.push({
        id: 'rfc7523-mint',
        from: 'auth-server',
        to: 'm2m-client',
        curveOffset: 40,
        status: 'verified',
        label: 'Signed token (aud: ledger, tax)',
        inspector: apiCallInspector,
      });
      packets.push({
        id: 'pkt-ch4-mint',
        edgeId: 'rfc7523-mint',
        kind: 'bearer_token',
        label: 'AS Access JWT',
        ttlLabel: '1h',
        status: 'verified',
        inspector: apiCallInspector,
      });
      exchanges.push({
        id: 'ex-ch4-mint',
        edgeId: 'rfc7523-mint',
        sender: 'Authorization Server',
        receiver: 'Billing',
        operation: 'Sign scoped JWT',
        verdictLabel: 'aud: ledger, tax',
        verdictTone: 'allowed',
        inspector: apiCallInspector,
      });
    } else {
      services.forEach((svc, idx) => {
        const isAudit = svc.key === 'audit';
        edges.push({
          id: `rfc7523-call-${svc.id}`,
          from: 'm2m-client',
          to: svc.id,
          curveOffset: idx === 0 ? 55 : 0,
          status: isAudit ? 'blocked' : 'verified',
          label:
            svc.key === targetApi
              ? isAudit
                ? '401 · Not in aud'
                : '200 · Allowed'
              : undefined,
          inspector: apiCallInspector,
        });
      });

      const activeSvcId =
        targetApi === 'audit'
          ? 'svc-audit'
          : targetApi === 'tax'
            ? 'svc-tax'
            : 'svc-ledger';

      packets.push({
        id: `pkt-ch4-call-${targetApi}`,
        edgeId: `rfc7523-call-${activeSvcId}`,
        kind: 'bearer_token',
        label: 'AS Access JWT',
        ttlLabel: '1h',
        status: targetApi === 'audit' ? 'blocked' : 'verified',
        inspector: apiCallInspector,
      });

      exchanges.push(
        {
          id: 'ex-ch4-ledger',
          edgeId: 'rfc7523-call-svc-ledger',
          sender: 'Billing',
          receiver: 'Ledger API',
          operation: 'Bearer AS JWT',
          verdictLabel: '200 · Allowed',
          verdictTone: 'allowed',
          inspector: apiCallInspector,
        },
        {
          id: 'ex-ch4-audit',
          edgeId: 'rfc7523-call-svc-audit',
          sender: 'Billing',
          receiver: 'Audit Stream',
          operation: 'Bearer AS JWT',
          verdictLabel: '401 · Not in aud',
          verdictTone: 'refused',
          inspector: apiCallInspector,
        }
      );
    }

    return {
      nodes,
      edges,
      packets,
      exchanges,
      metrics: [
        { label: 'Private Key', value: 'Stays in Billing Vault', tone: 'good' },
        {
          label: 'Token Audiences',
          value: 'ledger-api, tax-engine',
          tone: 'accent',
        },
      ],
      focusedMiniScene: {
        title:
          stepIndex === 0
            ? 'Public key registration'
            : stepIndex === 1
              ? 'Client assertion routing'
              : 'Downstream API check',
        actors: [
          { label: 'Billing', role: 'client', badge: '.pem vaulted' },
          {
            label:
              stepIndex <= 2 ? 'Auth Server' : targetMeta.name,
            role: stepIndex <= 2 ? 'authority' : 'resource',
            badge:
              stepIndex === 3
                ? targetMeta.allowed
                  ? '200 · Allowed'
                  : '401 · Refused'
                : 'Verifier',
          },
        ],
        arrowLabel:
          stepIndex === 0
            ? 'Register public key once'
            : stepIndex === 1
              ? '60s client assertion (§2.2)'
              : 'AS-minted Access JWT',
        verdictLabel:
          stepIndex === 1 && step2Pending
            ? 'Awaiting decision'
            : stepIndex === 3 && !targetMeta.allowed
              ? '401 · Refused'
              : 'Allowed',
        verdictTone:
          stepIndex === 1 && step2Pending
            ? 'pending'
            : stepIndex === 3 && !targetMeta.allowed
              ? 'refused'
              : 'allowed',
      },
      defaultInspector: exchanges[0]?.inspector ?? apiCallInspector,
    };
  },
};
