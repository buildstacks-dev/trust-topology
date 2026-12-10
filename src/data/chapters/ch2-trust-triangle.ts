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
import { getVerticalColumnLayout } from '../../lib/geometry';
import { buildSimulatedJwt, buildStaticApiKey } from '../../lib/tokenGenerator';
import { getClientName, getServiceName, toHostSlug } from './sharedNames';

export type TokenCheckScenario = 'valid' | 'wrong-aud' | 'expired' | 'read-only';

export interface Ch2State extends Record<string, unknown> {
  clients: number;
  services: number;
  authorityEnabled: boolean;
  tokenScenario: TokenCheckScenario;
}

export const ch2TrustTriangle: ChapterDefinition<Ch2State> = {
  id: 'ch2-trust-triangle',
  number: 2,
  shortTitle: 'Issuers & tokens',
  learnerQuestion: 'What changes when services trust one issuer?',
  technicalSubtitle: 'Authorization servers · Signed access tokens (RFC 9068)',
  timelineLabel: 'Historical example · Kerberos at MIT, 1988',
  timelineSourceUrl: 'https://web.mit.edu/kerberos/www/dialogue.html',
  timelineSourceLabel: 'MIT Kerberos Dialogue',
  pathGroup: 'foundations',
  v2Pilot: true,
  title: 'What changes when services trust one issuer?',
  subtitle:
    'Collapse pairwise secrets into issuer trust relationships, and trace how a receiver decides whether to accept a token.',
  track: 'foundations',
  trackLabel: 'Foundations · Trusted Third Party',
  implemented: true,
  initialState: {
    clients: 3,
    services: 4,
    authorityEnabled: false,
    tokenScenario: 'wrong-aud',
  },
  steps: [
    {
      id: 'ch2-beat-1',
      title: 'What if callers proved identity in one place?',
      explanation:
        'Inventory required 3 new keys yesterday (12 total) and Shipping joins next week, so follow Checkout as its first stop becomes a central issuer.',
      primaryActionLabel: 'Introduce Authorization Server',
      startStill: true,
      visibleControlIds: [],
      architectNote:
        'The historical link is Kerberos at MIT (1988), which used a trusted ticket service and symmetric keys. This chapter uses modern signed JWTs and public-key verification (JWKS) to illustrate the same architectural shift.',
      audioSrc: '/audio/ch2-b1.mp3',
      cues: [
        {
          id: 'ch2-b1-c1',
          text: 'Inventory went live yesterday. Three teams each had to arrange a new key. Next week, Shipping joins.',
          startSec: 0.0,
          endSec: 6.52,
          highlightNodes: ['client-0', 'client-1', 'client-2'],
          durationMs: 6520,
        },
        {
          id: 'ch2-b1-c2',
          text: 'You ask the team a different question. What if each caller could prove itself in one place, and Shipping could check who vouched for it?',
          startSec: 6.52,
          endSec: 15.38,
          highlightNodes: ['service-0', 'service-1', 'service-2', 'service-3'],
          durationMs: 8860,
        },
        {
          id: 'ch2-b1-c3',
          text: 'Follow Checkout once more. This time, its first stop is the issuer.',
          startSec: 15.38,
          endSec: 19.75,
          highlightNodes: ['client-0'],
          durationMs: 4370,
        },
      ],
    },
    {
      id: 'ch2-beat-2',
      title: 'Checkout proves itself to the issuer',
      explanation:
        '12 pairwise secrets collapse into 7 configured trust relationships: 3 caller registrations on the left and 4 services trusting one issuer on the right.',
      teachingNote:
        'Trade-off: central issuance removes per-caller secrets from services, but every service now depends on the issuer’s availability and signing-key security.',
      inspectButtonLabel: 'Inspect exchange',
      visibleControlIds: [],
      audioSrc: '/audio/ch2-b2.mp3',
      cues: [
        {
          id: 'ch2-b2-c1',
          text: 'Twelve pairwise secrets collapse into seven configured trust relationships: three caller registrations on the left, and four services trusting one issuer on the right.',
          startSec: 0.0,
          endSec: 11.81,
          highlightNodes: ['auth-server'],
          durationMs: 11810,
        },
        {
          id: 'ch2-b2-c2',
          text: 'Checkout authenticates once to the Authorization Server instead of holding keys for every API.',
          startSec: 11.81,
          endSec: 18.46,
          highlightNodes: ['client-0', 'auth-server'],
          highlightEdges: ['spoke-client-0'],
          durationMs: 6650,
        },
        {
          id: 'ch2-b2-c3',
          text: 'In return, every service now depends on that issuer’s availability and signing-key security.',
          startSec: 18.46,
          endSec: 24.96,
          highlightNodes: ['auth-server'],
          durationMs: 6500,
        },
      ],
    },
    {
      id: 'ch2-beat-3',
      title: 'The issuer signs a short-lived token',
      explanation:
        'If Orders and Ledger shared a signing secret, either could mint a token the other would accept. Here only the issuer holds the private key. Orders gets the public key from its trusted issuer and can check who signed the token and whether it changed.',
      quickCheck: { question: 'Could Ledger mint a valid Orders token with only the public key?', yesIsCorrect: false, explanation: 'Verification needs the public key. Creating a signature needs the private key held by the issuer. TLS protects the token in transit.' },
      inspectButtonLabel: 'Inspect exchange',
      visibleControlIds: [],
      audioSrc: '/audio/ch2-b3.mp3',
      cues: [
        {
          id: 'ch2-b3-c1',
          text: 'Suppose Orders and Ledger shared a signing secret. Either service could write its own token, and the other would accept the signature.',
          startSec: 0.0,
          endSec: 6.93,
          highlightNodes: ['auth-server'],
          durationMs: 6930,
        },
        {
          id: 'ch2-b3-c2',
          text: 'Give the signing key to the issuer alone. Now Orders can use a trusted public key to check the signature. It can spot a changed order permission, but it cannot sign a new one.',
          startSec: 6.93,
          endSec: 15.41,
          highlightNodes: ['auth-server', 'client-0'],
          highlightEdges: ['mint-return-0'],
          durationMs: 8480,
        },
      ],
    },
    {
      id: 'ch2-beat-4',
      title: 'Should Orders accept this token?',
      explanation: 'Issued by Acme · Intended for Ledger · Unexpired',
      postRevealExplanation:
        '401 · Orders refused the token because it was issued for Ledger.',
      prediction: {
        id: 'ch2-pred-wrong-aud',
        prompt: '',
        options: [
          {
            id: 'allow',
            label: 'Allow',
            isCorrect: false,
            feedback:
              'Even with a valid Acme signature and unexpired timestamp, Orders checks who the token was intended for (aud) and refuses tokens meant for Ledger.',
          },
          {
            id: 'refuse',
            label: 'Refuse',
            isCorrect: true,
            feedback:
              'A valid signature proves Acme signed it—but Orders still checks issuer, intended audience (aud), expiry, and permission before allowing POST /orders.',
          },
        ],
        skipLabel: 'Skip',
        revealStatePatch: { tokenScenario: 'wrong-aud' },
      },
      inspectButtonLabel: 'Inspect the checks',
      inspectDefaultTab: 'credential',
      tryItButtonLabel: 'Try another token',
      tryItPrompt:
        'Test how Orders API responds to different token claims under RFC 9068 §4.',
      deferTryItUntilReveal: true,
      visibleControlIds: ['tokenScenario'],
      audioSrc: '/audio/ch2-b4.mp3',
      revealAudioSrc: '/audio/ch2-b4-reveal.mp3',
      cues: [
        {
          id: 'ch2-b4-c1',
          text: 'Now Checkout calls Orders API to create an order.',
          startSec: 0.0,
          endSec: 3.45,
          highlightNodes: ['client-0'],
          highlightEdges: ['triangle-call-0-0'],
          durationMs: 3450,
        },
        {
          id: 'ch2-b4-c2',
          text: 'Look closely at the token it presents: it was genuinely signed by Acme’s issuer, and it hasn’t expired, but it was issued for Ledger API.',
          startSec: 3.45,
          endSec: 13.08,
          highlightEdges: ['triangle-call-0-0'],
          durationMs: 9630,
        },
        {
          id: 'ch2-b4-c3',
          text: 'Should Orders create the order?',
          startSec: 13.08,
          endSec: 15.26,
          highlightNodes: ['service-0'],
          durationMs: 2180,
        },
      ],
      revealCues: [
        {
          id: 'ch2-b4-r1',
          text: '401 Unauthorized. Orders refused the token because it was issued for Ledger, not Orders.',
          startSec: 0.0,
          endSec: 6.45,
          highlightNodes: ['service-0'],
          highlightEdges: ['triangle-call-0-0'],
          durationMs: 6450,
        },
        {
          id: 'ch2-b4-r2',
          text: 'A valid signature proves who signed the token, but the receiver still checks issuer, intended audience, expiry, and permission before allowing the request.',
          startSec: 6.45,
          endSec: 17.81,
          highlightNodes: ['service-0'],
          durationMs: 11360,
        },
      ],
    },
    {
      id: 'ch2-beat-5',
      title: 'How does trust scale as services grow?',
      explanation:
        'With one secret per pair, direct trust needs N × M pairwise secrets, while central issuance needs N + M configured trust relationships (N caller registrations + M service issuer configs).',
      tryItPrompt:
        'Scale callers and services or switch between Direct Mesh and Central Issuer to compare units.',
      visibleControlIds: ['authorityEnabled', 'clients', 'services'],
      architectNote:
        'Two questions carry us forward: how does a human approve a third-party app (Chapter 3), and what happens if someone copies a 1-hour bearer token (Chapter 6)?',
      audioSrc: '/audio/ch2-b5.mp3',
      cues: [
        {
          id: 'ch2-b5-c1',
          text: 'In a fully connected system with one secret per pair, direct trust scales as N times M pairwise secrets.',
          startSec: 0.0,
          endSec: 8.21,
          highlightNodes: ['client-0', 'service-0'],
          durationMs: 8210,
        },
        {
          id: 'ch2-b5-c2',
          text: 'Central issuance scales as N plus M configured trust relationships. Services stay decoupled from caller lists, while every API still enforces its own audience and permission checks.',
          startSec: 8.21,
          endSec: 22.49,
          highlightNodes: ['auth-server'],
          durationMs: 14280,
        },
      ],
    },
  ],
  controls: [
    {
      id: 'tokenScenario',
      type: 'segmented',
      label: 'Try another token presented to Orders API',
      options: [
        { value: 'wrong-aud', label: 'For Ledger (401)' },
        { value: 'valid', label: 'For Orders (201)' },
        { value: 'expired', label: 'Expired (401)' },
        { value: 'read-only', label: 'Read-only (403)' },
      ],
    },
    {
      id: 'authorityEnabled',
      type: 'toggle',
      label: 'Introduce Authorization Server (N + M)',
      activeLabel: 'Central Issuer Active (Switch to N × M)',
      variant: 'accent',
    },
    {
      id: 'clients',
      type: 'slider',
      label: 'Callers (N)',
      min: 1,
      max: 16,
      step: 1,
    },
    {
      id: 'services',
      type: 'slider',
      label: 'Services (M)',
      min: 1,
      max: 16,
      step: 1,
    },
  ],
  onStepEnter: (stepIndex, prev) => {
    if (stepIndex === 0) {
      return {
        ...prev,
        clients: 3,
        services: 4,
        authorityEnabled: false,
        tokenScenario: 'wrong-aud',
      };
    }
    if (stepIndex === 3) {
      // Step 4 starts cleanly on the Ledger token BEFORE the decision!
      return {
        ...prev,
        clients: 3,
        services: 4,
        authorityEnabled: true,
        tokenScenario: 'wrong-aud',
      };
    }
    return {
      ...prev,
      clients: stepIndex === 4 ? prev.clients : 3,
      services: stepIndex === 4 ? prev.services : 4,
      authorityEnabled: true,
      tokenScenario: 'valid',
    };
  },
  resolveScene: (state, stepIndex, meta): ResolvedScene => {
    const N = Math.max(1, Math.min(16, Number(state.clients) || 3));
    const M = Math.max(1, Math.min(16, Number(state.services) || 4));
    const authorityEnabled = Boolean(state.authorityEnabled);
    const isStep4 = stepIndex === 3;
    const step4Pending = isStep4 && !meta?.predictionResolved;

    const scenario: TokenCheckScenario = isStep4
      ? state.tokenScenario === 'valid' ||
        state.tokenScenario === 'expired' ||
        state.tokenScenario === 'read-only'
        ? state.tokenScenario
        : 'wrong-aud'
      : 'valid';

    const directCount = N * M;
    const centralCount = N + M;

    const clientLayout = getVerticalColumnLayout(N);
    const serviceLayout = getVerticalColumnLayout(M);

    const checkoutName = getClientName(0);
    const ordersName = getServiceName(0);
    const ordersHost = `${toHostSlug(ordersName)}.internal`;

    const nodes: ActorNodeSpec[] = [];
    const edges: EdgeSpec[] = [];
    const packets: PacketSpec[] = [];
    const exchanges: StationaryExchangeRow[] = [];

    for (let i = 0; i < N; i++) {
      const cName = getClientName(i);
      nodes.push({
        id: `client-${i}`,
        role: 'client',
        label: cName,
        subtitle:
          clientLayout.density === 'standard'
            ? authorityEnabled
              ? '1 issuer registration'
              : `${M} pairwise secrets`
            : undefined,
        x: 155,
        y: clientLayout.ys[i],
        density: clientLayout.density,
        badge: authorityEnabled ? '1 reg' : `${M} keys`,
        status: authorityEnabled && i === 0 ? 'active' : 'normal',
      });
    }

    if (authorityEnabled) {
      nodes.push({
        id: 'auth-server',
        role: 'authority',
        label: 'Authorization Server',
        subtitle: 'auth.acme.internal',
        x: 500,
        y: 330,
        density: 'standard',
        badge: 'ACME ISSUER',
        status: 'active',
        vault: {
          label: 'RSA Signing Key',
          locked: true,
          signingActive: stepIndex === 2,
        },
        inspector: {
          id: 'ch2-node-as',
          kind: 'node',
          rfc: 'RFC 9068',
          title: 'Authorization Server (Acme Issuer)',
          subtitle: `${N} caller registrations · ${M} services trust its public JWKS`,
          verdictLabel: 'Issuer Active',
          verdictTone: 'info',
          verdictSentence:
            'Authenticates callers once, checks central policy, and signs short-lived scoped tokens.',
          summary:
            'Publishes public verification keys at /.well-known/jwks.json while keeping the private signing key inside its vault.',
          whyItMatters:
            'New dependency: if the issuer is unreachable, callers cannot mint fresh tokens; if its signing key leaks, all connected services are exposed.',
        },
      });
    }

    const jwtHeader = {
      alg: 'RS256',
      typ: 'at+jwt',
      kid: 'as-key-2026-04',
    };
    const jwtPayload = {
      iss: 'https://auth.acme.internal',
      sub: 'caller:checkout',
      client_id: 'checkout',
      aud:
        scenario === 'wrong-aud'
          ? 'https://ledger-api.internal'
          : `https://${ordersHost}`,
      scope: scenario === 'read-only' ? 'orders:read' : 'orders:create',
      iat: scenario === 'expired' ? 1775590000 : 1775600000,
      exp: scenario === 'expired' ? 1775593600 : 1775603600,
      jti: 'tok_example_9f82c4',
    };
    const rawJwt = buildSimulatedJwt(jwtHeader, jwtPayload, `ch2-${scenario}`);
    const maskedJwt = `${rawJwt.slice(0, 20)}••••${rawJwt.slice(-12)}`;

    const verificationChecks: VerificationCheckItem[] = [
      {
        id: 'chk-key',
        label: '1. Select trusted public key',
        detail: 'Require typ at+jwt and an allowed algorithm (RS256 here). Select kid from the configured issuer’s cached JWKS.',
        status: 'pass',
      },
      {
        id: 'chk-sig',
        label: '2. Verify RS256 signature',
        detail: 'Signature is valid (genuinely signed by Acme’s issuer).',
        status: 'pass',
      },
      {
        id: 'chk-iss-exp',
        label: '3. Check issuer (iss) & expiry (exp)',
        detail:
          scenario === 'expired'
            ? 'FAILED: exp (1775593600) is in the past.'
            : 'Issuer matches Acme; token is unexpired.',
        status: scenario === 'expired' ? 'fail' : 'pass',
      },
      {
        id: 'chk-aud',
        label: '4. Check intended audience (aud)',
        detail:
          scenario === 'wrong-aud'
            ? 'FAILED: aud is https://ledger-api.internal, expected https://orders-api.internal.'
            : `Matches https://${ordersHost}.`,
        status: scenario === 'wrong-aud' ? 'fail' : 'pass',
      },
      {
        id: 'chk-scope',
        label: '5. Check operation permission (scope)',
        detail:
          scenario === 'read-only'
            ? 'FAILED: POST /orders requires orders:create; token grants orders:read.'
            : 'Token grants orders:create for POST /orders.',
        status: scenario === 'read-only' ? 'fail' : 'pass',
      },
    ];

    const isRefused = !step4Pending && scenario !== 'valid';
    const responseStatus = step4Pending
      ? 'Awaiting decision'
      : scenario === 'valid'
        ? '201 Created'
        : scenario === 'read-only'
          ? '403 Forbidden (insufficient_scope)'
          : '401 Unauthorized (invalid_token)';

    const verdictLabel = step4Pending
      ? 'Awaiting decision'
      : scenario === 'valid'
        ? 'Allowed · 201'
        : scenario === 'read-only'
          ? '403 · Refused'
          : '401 · Refused';

    const verdictSentence = step4Pending
      ? 'Checkout presented an unexpired Acme-signed token intended for Ledger to Orders API. Waiting for your decision.'
      : scenario === 'valid'
        ? '201 · Orders allowed POST /orders after verifying Acme’s signature, audience, expiry, and orders:create scope.'
        : scenario === 'wrong-aud'
          ? '401 · Orders refused the token because it was issued for Ledger.'
          : scenario === 'expired'
            ? '401 · Orders refused the token because its expiry timestamp has passed.'
            : '403 · Orders refused POST /orders because orders:read does not permit creating an order.';

    // Right column: Services
    for (let j = 0; j < M; j++) {
      const sName = getServiceName(j);
      const isOrdersTarget = authorityEnabled && j === 0 && stepIndex >= 3;
      nodes.push({
        id: `service-${j}`,
        role: 'resource',
        label: sName,
        subtitle:
          serviceLayout.density === 'standard'
            ? authorityEnabled
              ? 'Trusts 1 issuer JWKS'
              : `${N} local caller keys`
            : undefined,
        x: 845,
        y: serviceLayout.ys[j],
        density: serviceLayout.density,
        badge: isOrdersTarget
          ? step4Pending
            ? 'AWAITING DECISION'
            : isRefused
              ? verdictLabel.toUpperCase()
              : '201 · ALLOWED'
          : authorityEnabled
            ? '1 issuer'
            : `${N} keys`,
        status: isOrdersTarget
          ? step4Pending
            ? 'active'
            : isRefused
              ? 'blocked'
              : 'verified'
          : 'normal',
      });
    }

    const authRequestInspector: InspectorTargetData = {
      id: 'ch2-ex-authn',
      kind: 'packet',
      rfc: 'RFC 6749 §4.4',
      title: 'Authenticate once to the issuer',
      subtitle: 'Checkout proves identity and asks for a scoped token',
      senderLabel: checkoutName,
      receiverLabel: 'Authorization Server',
      verdictLabel: 'Issued · 200',
      verdictTone: 'allowed',
      verdictSentence:
        'Authorization Server authenticated Checkout and checked central policy before issuing a scoped token.',
      summary:
        'Checkout holds 1 identity registration with the Authorization Server instead of 4 separate service keys.',
      whyItMatters:
        'Adding Shipping next week requires zero changes to Checkout’s identity registration.',
      askQuestions: [
        {
          question: 'Who issued this?',
          answer:
            'The Authorization Server issues the access token after verifying Checkout’s identity.',
        },
        {
          question: 'Who checks it?',
          answer:
            'The Authorization Server checks Checkout’s credentials and policy rules at /oauth/token.',
        },
        {
          question: 'What happens if it expires?',
          answer:
            'Checkout calls /oauth/token again to obtain a fresh short-lived token—no manual secret rotation needed.',
        },
      ],
      http: {
        method: 'POST',
        url: 'https://auth.acme.internal/oauth/token',
        headers: {
          Host: 'auth.acme.internal',
          Authorization: 'Basic Y2hlY2tvdXQ6ZXhhbXBsZS1zZWNyZXQ=',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        maskedHeaders: { Host: 'auth.acme.internal', Authorization: 'Basic ••••', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `grant_type=client_credentials&resource=https://${ordersHost}&scope=orders:create`,
        responseStatus: '200 OK',
        responseBody: {
          access_token: maskedJwt,
          token_type: 'Bearer',
          expires_in: 3600,
        },
        transportNote:
          'Simulated application-layer HTTP over TLS. Credential values shown are synthetic examples.',
      },
      token: {
        isExampleData: true,
        tokenTypeLabel: 'Token Request Parameters (Example Data)',
        opaquePreview: {
          caller: 'checkout',
          requested_audience: `https://${ordersHost}`,
          requested_scope: 'orders:create',
        },
        receiverRecordsLabel: 'Stored by Authorization Server',
        receiverRecords: {
          registered_caller: 'checkout',
          policy_allows: ['orders:create on orders-api'],
        },
      },
    };

    const resourceCallInspector: InspectorTargetData = {
      id: `ch2-ex-resource-${scenario}-${step4Pending}`,
      kind: 'packet',
      rfc: 'RFC 9068 §4',
      title: step4Pending
        ? 'Token presented to Orders API'
        : scenario === 'valid'
          ? 'Orders API accepted POST /orders'
          : `Orders API refused POST /orders (${verdictLabel})`,
      subtitle: 'Signature + issuer + audience + expiry + permission checks',
      senderLabel: checkoutName,
      receiverLabel: ordersName,
      verdictLabel,
      verdictTone: step4Pending ? 'pending' : isRefused ? 'refused' : 'allowed',
      verdictSentence,
      summary:
        'Orders API never stores a secret for Checkout. It verifies Acme’s signature and enforces aud, exp, and scope locally.',
      whyItMatters:
        'Checking intended audience prevents a validly signed token meant for one API from being replayed against another.',
      askQuestions: [
        {
          question: 'Who issued this?',
          answer:
            'Acme’s Authorization Server (https://auth.acme.internal) signed this JWT using its private key (kid: as-key-2026-04).',
        },
        {
          question: 'Who checks it?',
          answer:
            'Orders API selects Acme’s trusted public key, verifies the signature, and checks iss, aud, exp, and scope.',
        },
        {
          question: 'What happens if it expires?',
          answer:
            'Once exp is in the past, Orders API refuses the token with 401 Unauthorized—even though the signature is still mathematically valid.',
        },
      ],
      http: {
        method: 'POST',
        url: `https://${ordersHost}/v1/orders`,
        headers: {
          Host: ordersHost,
          Authorization: `Bearer ${rawJwt}`,
          'Content-Type': 'application/json',
        },
        maskedHeaders: {
          Host: ordersHost,
          Authorization: `Bearer ${maskedJwt}`,
          'Content-Type': 'application/json',
        },
        body: { item_id: 'sku_4821', quantity: 1 },
        responseStatus,
        responseHeaders: isRefused ? { 'WWW-Authenticate': scenario === 'read-only'
          ? 'Bearer error="insufficient_scope", scope="orders:create"' : 'Bearer error="invalid_token"' } : undefined,
        responseBody: step4Pending
          ? { status: 'awaiting_receiver_decision' }
          : isRefused
            ? {
                error:
                  scenario === 'read-only' ? 'insufficient_scope' : 'invalid_token',
                signature_was_valid: true,
                decision: 'refused',
              }
            : {
                order_id: 'ord_example_704',
                caller: 'caller:checkout',
                decision: 'allowed',
              },
        transportNote:
          'Simulated application-layer HTTP over TLS. All token fields and signatures are synthetic examples.',
      },
      token: {
        rawToken: rawJwt,
        maskedToken: maskedJwt,
        isExampleData: true,
        tokenTypeLabel: 'Signed JWT Access Token (at+jwt · Example Data)',
        header: jwtHeader,
        payload: jwtPayload,
        verificationChecks: step4Pending ? undefined : verificationChecks,
        receiverRecordsLabel: `Trusted Issuer Config Stored by ${ordersName}`,
        receiverRecords: {
          trusted_issuer: 'https://auth.acme.internal',
          jwks_uri: 'https://auth.acme.internal/.well-known/jwks.json',
          expected_audience: `https://${ordersHost}`,
          required_scope_for_post_orders: 'orders:create',
        },
        claimAnnotations: [
          {
            claim: 'iss',
            label: 'Trusted Issuer',
            whyItMatters:
              'Orders API accepts tokens only from its configured trusted issuer URL.',
            highlight: 'good',
          },
          {
            claim: 'aud',
            label:
              scenario === 'wrong-aud'
                ? 'Intended for Ledger (Mismatch!)'
                : 'Intended API Audience',
            whyItMatters:
              'Must match https://orders-api.internal; a validly signed token for ledger-api is refused with 401.',
            highlight: scenario === 'wrong-aud' ? 'danger' : 'good',
          },
          {
            claim: 'exp',
            label:
              scenario === 'expired'
                ? 'Expired Timestamp (Refused!)'
                : '1-Hour Expiration',
            whyItMatters:
              'Bounds how long a token remains valid; Orders API rejects expired tokens even with a valid signature.',
            highlight: scenario === 'expired' ? 'danger' : 'warn',
          },
          {
            claim: 'scope',
            label:
              scenario === 'read-only'
                ? 'Insufficient Scope (403!)'
                : 'Granted Permission',
            whyItMatters:
              'Orders API enforces that POST /orders requires orders:create, not just orders:read.',
            highlight: scenario === 'read-only' ? 'danger' : 'good',
          },
        ],
      },
    };

    if (!authorityEnabled) {
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < M; j++) {
          edges.push({
            id: `direct-${i}-${j}`,
            from: `client-${i}`,
            to: `service-${j}`,
            status: i === 0 && j === 0 ? 'active' : 'mesh-bg',
          });
        }
      }

      const staticKey = buildStaticApiKey('checkout', 'orders-api');
      const directInspector: InspectorTargetData = {
        id: 'ch2-direct-baseline',
        kind: 'packet',
        title: `Pairwise baseline (${N} × ${M} = ${directCount} secrets)`,
        subtitle: 'Before introducing one central issuer',
        senderLabel: checkoutName,
        receiverLabel: ordersName,
        verdictLabel: `${directCount} secrets`,
        verdictTone: 'pending',
        verdictSentence: `Without a central issuer, ${N} callers and ${M} services maintain ${directCount} pairwise secrets.`,
        summary:
          'Introduce the Authorization Server to collapse pairwise secrets into configured trust relationships with one issuer.',
        whyItMatters: `Switching from ${directCount} pairwise secrets to ${centralCount} configured trust relationships decouples callers from downstream services.`,
        token: {
          rawToken: staticKey,
          maskedToken: `${staticKey.slice(0, 12)}••••${staticKey.slice(-4)}`,
          isExampleData: true,
          tokenTypeLabel: 'Static Pairwise API Key (Baseline)',
          opaquePreview: {
            pairwise_secrets: `${N} × ${M} = ${directCount}`,
            central_trust_relationships: `${N} + ${M} = ${centralCount}`,
          },
        },
      };

      if (stepIndex !== 0) {
        packets.push({
          id: 'ch2-pkt-direct',
          edgeId: 'direct-0-0',
          kind: 'static_key',
          label: 'Pairwise key',
          inspector: directInspector,
        });
      }

      exchanges.push({
        id: 'ex-ch2-direct',
        edgeId: 'direct-0-0',
        sender: checkoutName,
        receiver: ordersName,
        operation: 'POST /orders (pairwise)',
        verdictLabel: `${directCount} secrets`,
        verdictTone: 'pending',
        inspector: directInspector,
      });

      return {
        nodes,
        edges,
        packets,
        exchanges,
        metrics: [
          {
            label: 'Pairwise Secrets (N × M)',
            value: String(directCount),
            tone: 'warn',
          },
          {
            label: 'With 1 Issuer (N + M)',
            value: `${centralCount} trust links`,
            tone: 'good',
          },
        ],
        tryItOutcome: `Direct mesh: ${N} × ${M} = ${directCount} pairwise secrets (versus ${centralCount} configured trust relationships with 1 issuer).`,
        focusedMiniScene: {
          title: 'Baseline pairwise trust',
          actors: [
            { label: checkoutName, role: 'client', badge: `${M} keys` },
            { label: ordersName, role: 'resource', badge: `${N} keys` },
          ],
          arrowLabel: `${directCount} pairwise secrets`,
          verdictLabel: 'Direct mesh',
          verdictTone: 'pending',
        },
        defaultInspector: directInspector,
      };
    }

    // Hub-and-spoke N + M edges
    for (let i = 0; i < N; i++) {
      const isPrimary = i === 0;
      edges.push({
        id: `spoke-client-${i}`,
        from: `client-${i}`,
        to: 'auth-server',
        curveOffset: isPrimary && stepIndex === 2 ? -22 : 0,
        status: isPrimary && stepIndex <= 2 ? 'active' : 'mesh-bg',
        label: isPrimary && stepIndex === 1 ? 'POST /oauth/token' : undefined,
        inspector: isPrimary ? authRequestInspector : undefined,
      });
    }

    for (let j = 0; j < M; j++) {
      const isPrimary = j === 0;
      edges.push({
        id: `spoke-service-${j}`,
        from: 'auth-server',
        to: `service-${j}`,
        dashed: true,
        status: isPrimary && stepIndex >= 3 ? 'verified' : 'mesh-bg',
        label: isPrimary && stepIndex >= 3 ? 'Acme public JWKS' : undefined,
        inspector: isPrimary ? resourceCallInspector : undefined,
      });
    }

    if (stepIndex <= 1) {
      packets.push({
        id: 'ch2-pkt-authn',
        edgeId: 'spoke-client-0',
        kind: 'http_request',
        label: 'Caller proof',
        inspector: authRequestInspector,
      });
      exchanges.push({
        id: 'ex-ch2-authn',
        edgeId: 'spoke-client-0',
        sender: checkoutName,
        receiver: 'Authorization Server',
        operation: 'POST /oauth/token',
        verdictLabel: 'Authenticated',
        verdictTone: 'allowed',
        inspector: authRequestInspector,
      });
    } else if (stepIndex === 2) {
      const issuance: InspectorTargetData = {
        ...authRequestInspector, id: 'ch2-issued-token', senderLabel: 'Authorization Server', receiverLabel: checkoutName,
        title: 'The issuer returns Checkout’s access token', verdictLabel: '200 · Token issued',
        verdictSentence: 'Checkout receives the signed token in the HTTPS token response.',
        token: { rawToken: rawJwt, maskedToken: maskedJwt, isExampleData: true, tokenTypeLabel: 'Issued access token', header: jwtHeader, payload: jwtPayload },
      };
      edges.push({
        id: 'mint-return-0',
        from: 'auth-server',
        to: 'client-0',
        curveOffset: 38,
        status: 'verified',
        label: 'Signed token (1h)',
        inspector: issuance,
      });
      packets.push({
        id: 'ch2-pkt-mint',
        edgeId: 'mint-return-0',
        kind: 'bearer_token',
        label: 'Access JWT',
        ttlLabel: '1h',
        ttlProgress: 0.9,
        status: 'verified',
        inspector: issuance,
      });
      exchanges.push({
        id: 'ex-ch2-mint',
        edgeId: 'mint-return-0',
        sender: 'Authorization Server',
        receiver: checkoutName,
        operation: 'Sign scoped JWT',
        verdictLabel: 'Issued · 1h',
        verdictTone: 'allowed',
        inspector: issuance,
      });
    } else {
      const avgTopY = (clientLayout.ys[0] + serviceLayout.ys[0]) / 2;
      const safeTriangleOffset = (195 - avgTopY) / 0.75;

      const edgeStatus: EdgeSpec['status'] = step4Pending
        ? 'active'
        : isRefused
          ? 'blocked'
          : 'verified';

      const edgeLabel = step4Pending
        ? 'Acme · For Ledger · Unexpired'
        : isRefused
          ? `aud: ledger → ${verdictLabel}`
          : 'POST /orders · 201 Allowed';

      edges.push({
        id: 'triangle-call-0-0',
        from: 'client-0',
        to: 'service-0',
        curveOffset: safeTriangleOffset,
        status: edgeStatus,
        label: edgeLabel,
        inspector: resourceCallInspector,
      });
      packets.push({
        id: `ch2-pkt-call-${scenario}-${step4Pending}`,
        edgeId: 'triangle-call-0-0',
        kind: 'bearer_token',
        label:
          scenario === 'wrong-aud'
            ? 'For Ledger'
            : scenario === 'expired'
              ? 'Expired JWT'
              : scenario === 'read-only'
                ? 'orders:read'
                : 'For Orders',
        ttlLabel: scenario === 'expired' ? '0s' : '1h',
        ttlProgress: scenario === 'expired' ? 0 : 0.82,
        status: step4Pending ? 'normal' : isRefused ? 'blocked' : 'verified',
        inspector: resourceCallInspector,
      });
      exchanges.push({
        id: `ex-ch2-call-${scenario}-${step4Pending}`,
        edgeId: 'triangle-call-0-0',
        sender: checkoutName,
        receiver: ordersName,
        operation: 'POST /orders',
        verdictLabel,
        verdictTone: step4Pending
          ? 'pending'
          : isRefused
            ? 'refused'
            : 'allowed',
        inspector: resourceCallInspector,
      });
    }

    const activeEx = exchanges[0];

    return {
      nodes,
      edges,
      packets,
      exchanges,
      metrics: isStep4
        ? [
            {
              label: 'Token',
              value:
                scenario === 'wrong-aud'
                  ? 'Acme · For Ledger · Unexpired'
                  : scenario === 'expired'
                    ? 'Acme · For Orders · Expired'
                    : scenario === 'read-only'
                      ? 'Acme · For Orders · Read-only'
                      : 'Acme · For Orders · Unexpired',
              tone: 'accent',
            },
            {
              label: 'Orders Verdict',
              value: verdictLabel,
              tone: step4Pending ? 'warn' : isRefused ? 'danger' : 'good',
            },
          ]
        : [
            {
              label: 'Before (N × M)',
              value: `${directCount} secrets`,
              tone: 'neutral',
            },
            {
              label: 'Now (N + M)',
              value: `${centralCount} trust links`,
              subvalue: `${N} callers + ${M} services`,
              tone: 'good',
            },
          ],
      tryItOutcome: isStep4
        ? undefined
        : `Central issuer: ${N} caller registrations + ${M} service issuer configs = ${centralCount} configured trust relationships (versus ${directCount} pairwise secrets).`,
      focusedMiniScene: {
        title: isStep4 ? 'Token decision at Orders' : 'Trust triangle',
        actors: [
          { label: checkoutName, role: 'client', badge: 'Caller' },
          { label: 'Acme Issuer', role: 'authority', badge: 'Signer' },
          {
            label: ordersName,
            role: 'resource',
            badge: isStep4 ? verdictLabel : 'Verifier',
          },
        ],
        arrowLabel:
          isStep4 && step4Pending
            ? 'Acme · For Ledger · Unexpired'
            : (activeEx?.operation ?? 'POST /orders'),
        verdictLabel: activeEx?.verdictLabel ?? verdictLabel,
        verdictTone:
          activeEx?.verdictTone ??
          (step4Pending ? 'pending' : isRefused ? 'refused' : 'allowed'),
      },
      // No redundant top banner repeating the verdict on Step 4!
      defaultInspector: activeEx?.inspector ?? resourceCallInspector,
    };
  },
};
