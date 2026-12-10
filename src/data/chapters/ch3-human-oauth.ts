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

export type Ch3Case = 'write-event' | 'read-events' | 'send-id-token';

export interface Ch3State extends Record<string, unknown> {
  apiCase: Ch3Case;
  passwordAntiPattern: boolean;
}

export const ch3HumanOAuth: ChapterDefinition<Ch3State> = {
  id: 'ch3-human-oauth',
  number: 3,
  shortTitle: 'OAuth & OIDC',
  learnerQuestion: 'How can a calendar app act for Alice?',
  technicalSubtitle: 'Sign-in and delegated access · OAuth 2.0 & OIDC',
  timelineLabel: 'OAuth 2.0 (2012) · OIDC (2014) · PKCE (2015)',
  timelineSourceUrl: 'https://www.rfc-editor.org/info/rfc6749/',
  timelineSourceLabel: 'RFC 6749',
  pathGroup: 'core',
  v2Pilot: false,
  title: 'How can a calendar app act for Alice?',
  subtitle:
    'Separate human sign-in, browser session continuity, delegated consent, and scoped API calls.',
  track: 'human-identity',
  trackLabel: 'Human Identity · Delegated Access',
  implemented: true,
  initialState: {
    apiCase: 'write-event',
    passwordAntiPattern: false,
  },
  steps: [
    {
      id: 'ch3-beat-1',
      title: 'How does Acme SSO know it is Alice?',
      explanation:
        'Alice signs in directly at Acme SSO with her passkey, establishing a browser session cookie at sso.acme.io before any third-party app enters the picture.',
      primaryActionLabel: 'Sign in with passkey',
      startStill: true,
      visibleControlIds: [],
      audioSrc: '/audio/ch3-b1.mp3',
      cues: [
        {
          id: 'ch3-b1-c1',
          text: 'Before any third-party app enters the picture, Alice signs in directly at Acme SSO using her passkey.',
          highlightNodes: ['human-browser', 'idp-server'],
          highlightEdges: ['oauth-0-signin'],
          durationMs: 6000,
        },
        {
          id: 'ch3-b1-c2',
          text: 'Acme SSO establishes a browser session cookie for Alice. Her password or passkey never touches any outside app.',
          highlightNodes: ['idp-server'],
          durationMs: 6500,
        },
      ],
    },
    {
      id: 'ch3-beat-2',
      title: 'Alice approves read-only calendar access',
      explanation:
        'Alice wants Calendar Sync to read her meetings. How can she give this one app read access and later withdraw it? OAuth lets her approve that permission at Acme SSO. OpenID Connect lets the app learn who signed in.',
      teachingNote:
        'Notice four distinct moments: (1) Alice authenticated at Acme SSO, (2) her browser session persisted, (3) she consented to read-only access, and (4) the browser received a single-use code—not an access token.',
      inspectButtonLabel: 'Inspect authorization code',
      visibleControlIds: [],
      audioSrc: '/audio/ch3-b2.mp3',
      cues: [
        {
          id: 'ch3-b2-c1',
          text: 'Alice wants Calendar Sync to show her meetings. Why give it her password when all it needs is permission to read one calendar?',
          highlightNodes: ['client-app'],
          durationMs: 4800,
        },
        {
          id: 'ch3-b2-c2',
          text: 'Calendar Sync redirects her browser to Acme SSO. Because her SSO session already exists, she doesn’t retype credentials—she just approves read-only calendar access.',
          highlightNodes: ['human-browser', 'idp-server'],
          highlightEdges: ['oauth-1-consent'],
          durationMs: 8000,
        },
        {
          id: 'ch3-b2-c3',
          text: 'Acme SSO redirects back with a sixty-second, single-use authorization code bound to a PKCE challenge.',
          highlightNodes: ['client-app'],
          highlightEdges: ['oauth-2-redirect'],
          durationMs: 6000,
        },
      ],
    },
    {
      id: 'ch3-beat-3',
      title: 'Back-channel exchange issues two separate tokens',
      explanation:
        'Calendar Sync trades the code + PKCE verifier at POST /oauth/token for an ID Token (OIDC — who signed in, aud = Calendar Sync) and an Access Token (OAuth — API capability, aud = Calendar API).',
      inspectButtonLabel: 'Inspect tokens',
      visibleControlIds: [],
      audioSrc: '/audio/ch3-b3.mp3',
      cues: [
        {
          id: 'ch3-b3-c1',
          text: 'Behind the scenes, Calendar Sync exchanges that authorization code and its PKCE verifier at the token endpoint.',
          highlightNodes: ['client-app', 'idp-server'],
          highlightEdges: ['oauth-3-exchange'],
          durationMs: 6500,
        },
        {
          id: 'ch3-b3-c2',
          text: 'Acme SSO returns two separate tokens: an ID token telling Calendar Sync who signed in, and an access token scoped strictly to reading events from the Calendar API.',
          highlightNodes: ['client-app'],
          highlightEdges: ['oauth-3-return-id', 'oauth-3-return-at'],
          durationMs: 8500,
        },
      ],
    },
    {
      id: 'ch3-beat-4',
      title: 'Should Calendar API let Calendar Sync create an event?',
      explanation:
        'Signed in as Alice · Scope: calendar.events:read · Request: POST /v1/events',
      postRevealExplanation:
        '403 · Calendar API refused POST /events because Alice only approved calendar.events:read.',
      prediction: {
        id: 'ch3-pred-write-event',
        prompt: '',
        options: [
          {
            id: 'allow',
            label: 'Allow',
            isCorrect: false,
            feedback:
              'Alice signed in cleanly and owns full rights to her calendar—but Calendar Sync only holds a delegated token scoped to calendar.events:read.',
          },
          {
            id: 'refuse',
            label: 'Refuse',
            isCorrect: true,
            feedback:
              'Sign-in proves who Alice is, while the OAuth scope bounds what Calendar Sync can do on her behalf.',
          },
        ],
        skipLabel: 'Skip',
        revealStatePatch: { apiCase: 'write-event' },
      },
      inspectButtonLabel: 'Inspect the checks',
      inspectDefaultTab: 'credential',
      tryItButtonLabel: 'Try another request',
      tryItPrompt:
        'Compare a permitted read, a refused write, and mistakenly sending the ID Token to the Calendar API.',
      deferTryItUntilReveal: true,
      visibleControlIds: ['apiCase'],
      audioSrc: '/audio/ch3-b4.mp3',
      revealAudioSrc: '/audio/ch3-b4-reveal.mp3',
      cues: [
        {
          id: 'ch3-b4-c1',
          text: 'Alice signed in cleanly, and Calendar Sync holds a valid access token from Acme SSO.',
          highlightNodes: ['client-app'],
          durationMs: 5000,
        },
        {
          id: 'ch3-b4-c2',
          text: 'Now Calendar Sync sends POST events to create a meeting on Alice’s calendar.',
          highlightEdges: ['oauth-4-api'],
          durationMs: 4500,
        },
        {
          id: 'ch3-b4-c3',
          text: 'Should the Calendar API create the event?',
          highlightNodes: ['resource-api'],
          durationMs: 3000,
        },
      ],
      revealCues: [
        {
          id: 'ch3-b4-r1',
          text: '403 Forbidden. Sign-in proves who Alice is, but delegated API access is limited to what she approved.',
          highlightNodes: ['resource-api'],
          highlightEdges: ['oauth-4-api'],
          durationMs: 6000,
        },
        {
          id: 'ch3-b4-r2',
          text: 'Because this token only grants calendar read scope, the Calendar API refuses any write request.',
          highlightNodes: ['resource-api'],
          durationMs: 5500,
        },
      ],
    },
    {
      id: 'ch3-beat-5',
      title: 'What if the app asked for Alice’s password instead?',
      explanation:
        'Toggle the pre-OAuth password anti-pattern to see why a shared password exposes a reusable secret without per-app permissions.',
      inspectButtonLabel: 'Inspect exchange',
      visibleControlIds: ['passwordAntiPattern'],
      audioSrc: '/audio/ch3-b5.mp3',
      cues: [
        {
          id: 'ch3-b5-c1',
          text: 'Compare that with asking Alice for her raw password. The app now knows a reusable secret. Multi-factor authentication may still block sign-in, and a passkey-only account may have no password to share.',
          highlightNodes: ['human-browser', 'client-app'],
          durationMs: 9000,
        },
      ],
    },
  ],
  controls: [
    {
      id: 'apiCase',
      type: 'segmented',
      label: 'Test what Calendar API receives',
      options: [
        { value: 'write-event', label: 'POST /events (403)' },
        { value: 'read-events', label: 'GET /events (200)' },
        { value: 'send-id-token', label: 'Send ID Token (401)' },
      ],
    },
    {
      id: 'passwordAntiPattern',
      type: 'toggle',
      label: 'Compare with raw password sharing',
      activeLabel: 'Password Anti-Pattern Active (Restore OAuth)',
      variant: 'danger',
    },
  ],
  onStepEnter: (stepIndex, prev) => {
    if (stepIndex === 3) {
      return { ...prev, apiCase: 'write-event', passwordAntiPattern: false };
    }
    return { ...prev, passwordAntiPattern: false };
  },
  resolveScene: (state, stepIndex, meta): ResolvedScene => {
    const antiPattern = stepIndex === 4 && Boolean(state.passwordAntiPattern);
    const isStep4 = stepIndex === 3;
    const step4Pending = isStep4 && !meta?.predictionResolved;
    const apiCase: Ch3Case = isStep4
      ? state.apiCase === 'read-events' || state.apiCase === 'send-id-token'
        ? state.apiCase
        : 'write-event'
      : 'read-events';

    const idTokenHeader = { alg: 'RS256', typ: 'JWT', kid: 'sso-oidc-2026' };
    const idTokenPayload = {
      iss: 'https://sso.acme.io',
      sub: 'user_alice_94a1',
      aud: 'client_calendar_sync_app',
      email: 'alice@acme.io',
      amr: ['webauthn'],
      iat: 1775600000,
      exp: 1775603600,
    };
    const rawIdToken = buildSimulatedJwt(idTokenHeader, idTokenPayload, 'oidc');
    const maskedId = `${rawIdToken.slice(0, 18)}••••${rawIdToken.slice(-10)}`;

    const atHeader = { alg: 'RS256', typ: 'at+jwt', kid: 'sso-oidc-2026' };
    const atPayload = {
      iss: 'https://sso.acme.io',
      sub: 'user_alice_94a1',
      aud: 'https://api.calendar.io',
      client_id: 'client_calendar_sync_app',
      scope: 'calendar.events:read',
      jti: 'calendar-read-01',
      iat: 1775600000,
      exp: 1775603600,
    };
    const rawAt = buildSimulatedJwt(atHeader, atPayload, 'oauth-at');
    const maskedAt = `${rawAt.slice(0, 18)}••••${rawAt.slice(-10)}`;

    const comparison = {
      title: 'ID Token (OIDC) vs. Access Token (OAuth 2.0)',
      columns: [
        { key: 'id_token', label: 'ID Token (OIDC)', highlight: apiCase === 'send-id-token' },
        { key: 'access_token', label: 'Access Token (OAuth)', highlight: apiCase !== 'send-id-token' },
      ],
      rows: [
        {
          dimension: 'Question answered',
          values: {
            id_token: 'Who signed in?',
            access_token: 'What API actions are permitted?',
          },
        },
        {
          dimension: 'Audience (aud)',
          values: {
            id_token: 'client_calendar_sync_app',
            access_token: 'https://api.calendar.io',
          },
        },
        {
          dimension: 'Intended receiver',
          values: {
            id_token: 'Calendar Sync App',
            access_token: 'Calendar Resource API',
          },
        },
      ],
    };

    const signInInspector: InspectorTargetData = {
      id: 'ch3-signin-passkey',
      kind: 'packet',
      rfc: 'WebAuthn + SSO Session',
      title: 'Alice signs in at Acme SSO',
      subtitle: 'Direct passkey authentication · Browser session created',
      senderLabel: 'Alice (Browser)',
      receiverLabel: 'Acme SSO',
      verdictLabel: 'Session active',
      verdictTone: 'allowed',
      verdictSentence:
        'Acme SSO checked the challenge, origin, RP ID hash, presence and required user verification, and verified the signature with Alice’s registered public key. It then set a session cookie.',
      summary:
        'No third-party application participates in Alice’s sign-in. That browser session persists when Calendar Sync later redirects her here.',
      whyItMatters:
        'Separating sign-in at the IdP from app consent prevents third-party apps from ever touching Alice’s passkey or password.',
      http: {
        method: 'POST',
        url: 'https://sso.acme.io/auth/passkey/verify',
        headers: { Host: 'sso.acme.io', 'Content-Type': 'application/json' },
        body: { id: 'example_credential', rawId: 'example_credential', type: 'public-key',
          response: { clientDataJSON: '…', authenticatorData: '…', signature: '…', userHandle: null } },
        responseStatus: '200 OK',
        responseHeaders: { 'Set-Cookie': 'acme_sso_session=…; Secure; HttpOnly; SameSite=Lax' },
        responseBody: { session_user: 'alice@acme.io', amr: ['webauthn'] },
        transportNote: 'Simulated application-layer HTTP over TLS (example data).',
      },
    };

    const authCodeInspector: InspectorTargetData = {
      id: 'ch3-auth-code',
      kind: 'packet',
      rfc: 'RFC 6749 + RFC 7636 (PKCE)',
      title: 'Single-use Authorization Code (PKCE bound)',
      subtitle: '60s front-channel redirect · Bound to S256 challenge',
      senderLabel: 'Acme SSO',
      receiverLabel: 'Calendar Sync App',
      verdictLabel: 'Consent approved',
      verdictTone: 'allowed',
      verdictSentence:
        'Alice approved calendar.events:read. Acme SSO returned a 60-second code redeemable only with Calendar Sync’s PKCE verifier.',
      summary:
        'After consent, the browser follows Location to Calendar Sync. The app checks state against the login session and redeems the code over its back channel.',
      whyItMatters:
        'Even if a malicious script reads the redirect URL, it cannot redeem the code without the app’s in-memory code_verifier.',
      askQuestions: [
        {
          question: 'Who issued this?',
          answer: 'Acme SSO issued the 60-second authorization code after Alice clicked Approve.',
        },
        {
          question: 'Who checks it?',
          answer: 'Acme SSO validates both the code and SHA256(code_verifier) during the back-channel POST /oauth/token call.',
        },
        {
          question: 'What happens if it expires?',
          answer: 'After 60 seconds (or after 1 use), the code is rejected and cannot be redeemed.',
        },
      ],
      http: {
        method: 'GET',
        url: 'https://sso.acme.io/authorize?' + new URLSearchParams({
          response_type: 'code', client_id: 'client_calendar_sync_app', redirect_uri: 'https://calendar-sync.app/callback',
          scope: 'openid email calendar.events:read', state: 'xyz987',
          code_challenge_method: 'S256', code_challenge: 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
        }),
        headers: { Host: 'sso.acme.io' },
        responseStatus: '302 Found',
        responseHeaders: { Location: 'https://calendar-sync.app/callback?code=splxlOBeZQQYbYS6WxSbIA&state=xyz987' },
        transportNote: 'Simulated application-layer HTTP over TLS (example data).',
      },
      token: {
        rawToken: 'splxlOBeZQQYbYS6WxSbIA',
        maskedToken: 'splxlO••••SbIA',
        isExampleData: true,
        tokenTypeLabel: 'Authorization Code (Example Data)',
        opaquePreview: {
          ttl: '60 seconds (single use)',
          code_challenge_method: 'S256 (PKCE)',
          approved_scope: 'openid email calendar.events:read',
        },
      },
    };

    const tokenExchange: InspectorTargetData = {
      id: 'ch3-token-exchange', kind: 'packet', title: 'Calendar Sync redeems the code',
      subtitle: 'One HTTPS response contains both tokens', senderLabel: 'Calendar Sync', receiverLabel: 'Acme SSO',
      verdictLabel: '200 · Code redeemed', verdictTone: 'allowed',
      summary: 'Acme SSO authenticates this confidential web app, checks the unused code and redirect URI, and compares the S256 hash of the verifier with the original challenge.',
      whyItMatters: 'The app can identify Alice and separately present her delegated access token to Calendar.',
      http: { method: 'POST', url: 'https://sso.acme.io/oauth/token',
        headers: { Authorization: 'Basic ••••', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'authorization_code', code: 'splxlOBeZQQYbYS6WxSbIA',
          redirect_uri: 'https://calendar-sync.app/callback', code_verifier: 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk' }).toString(),
        responseStatus: '200 OK', responseBody: { access_token: maskedAt, id_token: maskedId, token_type: 'Bearer', expires_in: 3600 } },
    };
    const issuedAccess: InspectorTargetData = {
      ...tokenExchange, id: 'ch3-issued-access', title: 'Calendar Sync receives the API credential',
      senderLabel: 'Acme SSO', receiverLabel: 'Calendar Sync',
      token: { rawToken: rawAt, maskedToken: maskedAt, isExampleData: true, tokenTypeLabel: 'Delegated access token', header: atHeader, payload: atPayload },
    };

    const idTokenInspector: InspectorTargetData = {
      http: tokenExchange.http,
      id: 'ch3-id-token',
      kind: 'packet',
      rfc: 'OpenID Connect 1.0 (2014)',
      title: 'OIDC ID Token (for Calendar Sync App)',
      subtitle: 'Proves Alice signed in · aud = client_calendar_sync_app',
      senderLabel: 'Acme SSO',
      receiverLabel: 'Calendar Sync App',
      verdictLabel: 'Sign-in proof',
      verdictTone: 'info',
      verdictSentence:
        'Calendar Sync verified the ID Token to display "Signed in as alice@acme.io"—this token is NOT meant for the Calendar API.',
      summary:
        'ID Tokens authenticate the human to the client app. Their aud claim names the client app, not downstream APIs.',
      whyItMatters:
        'Sending an ID Token to an external API causes audience failure (or worse, lets a rogue API impersonate Alice).',
      token: {
        rawToken: rawIdToken,
        maskedToken: maskedId,
        isExampleData: true,
        tokenTypeLabel: 'OIDC ID Token (RS256 · Example Data)',
        header: idTokenHeader,
        payload: idTokenPayload,
        claimAnnotations: [
          {
            claim: 'aud',
            label: 'Audience = Calendar Sync App',
            whyItMatters:
              'Intended strictly for client_calendar_sync_app, never for api.calendar.io.',
            highlight: 'warn',
          },
          {
            claim: 'amr',
            label: 'Passkey Verified at IdP',
            whyItMatters: 'Confirms Alice authenticated with WebAuthn at Acme SSO.',
            highlight: 'good',
          },
        ],
      },
    };

    const isRefused = !step4Pending && apiCase !== 'read-events';
    const apiVerdictLabel = step4Pending
      ? 'Awaiting decision'
      : apiCase === 'read-events'
        ? '200 · Allowed'
        : apiCase === 'send-id-token'
          ? '401 · Refused'
          : '403 · Refused';

    const apiVerdictSentence = step4Pending
      ? 'Calendar Sync sent POST /v1/events with Alice’s read-only access token. Waiting for your decision.'
      : apiCase === 'read-events'
        ? '200 · Calendar API allowed GET /v1/events because the token is valid for api.calendar.io and grants calendar.events:read.'
        : apiCase === 'send-id-token'
          ? '401 · Calendar API refused the ID Token because its aud is client_calendar_sync_app, not api.calendar.io.'
          : '403 · Calendar API refused POST /events because Alice only approved calendar.events:read.';

    const apiChecks: VerificationCheckItem[] = [
      {
        id: 'c3-sig',
        label: '1. Check token type, algorithm, issuer signature and expiry',
        detail: apiCase === 'send-id-token' ? 'Wrong token profile for this API.' : 'Expected at+jwt, allowed RS256, trusted issuer and unexpired token.',
        status: apiCase === 'send-id-token' ? 'fail' : 'pass',
      },
      {
        id: 'c3-aud',
        label: '2. Check intended audience (aud)',
        detail:
          apiCase === 'send-id-token'
            ? 'FAILED: ID Token aud is client_calendar_sync_app, expected https://api.calendar.io.'
            : 'Matches https://api.calendar.io.',
        status: apiCase === 'send-id-token' ? 'fail' : 'pass',
      },
      {
        id: 'c3-scope',
        label: '3. Check delegated permission (scope)',
        detail:
          apiCase === 'write-event'
            ? 'FAILED: POST /v1/events requires calendar.events:write; Alice approved calendar.events:read only.'
            : apiCase === 'send-id-token'
              ? 'Not evaluated — ID Token has no API scopes.'
              : 'GET /v1/events satisfied by calendar.events:read.',
        status:
          apiCase === 'send-id-token' ? 'neutral' : apiCase === 'write-event' ? 'fail' : 'pass',
      },
    ];

    const apiInspector: InspectorTargetData = {
      id: `ch3-api-${apiCase}-${step4Pending}`,
      kind: 'packet',
      rfc: 'RFC 6749 + RFC 9068',
      title: step4Pending
        ? 'POST /v1/events presented to Calendar API'
        : apiCase === 'read-events'
          ? 'Calendar API allowed GET /v1/events'
          : `Calendar API refused request (${apiVerdictLabel})`,
      subtitle: 'Delegated access check on behalf of Alice',
      senderLabel: 'Calendar Sync App',
      receiverLabel: 'Calendar API',
      verdictLabel: apiVerdictLabel,
      verdictTone: step4Pending ? 'pending' : isRefused ? 'refused' : 'allowed',
      verdictSentence: apiVerdictSentence,
      summary:
        'Calendar API checks Acme SSO’s signature, confirms aud is api.calendar.io, and enforces the exact scope Alice consented to.',
      whyItMatters:
        'Alice’s sign-in proves who she is; the OAuth scope guarantees third-party apps stay inside least-privilege boundaries.',
      askQuestions: [
        {
          question: 'Who issued this?',
          answer: 'Acme SSO issued this token after Alice approved calendar.events:read.',
        },
        {
          question: 'Who checks it?',
          answer: 'Calendar API verifies Acme SSO’s signature, aud, exp, and scope for the requested operation.',
        },
        {
          question: 'What happens if it expires?',
          answer: 'Calendar API rejects expired access tokens with 401; Alice can also revoke Calendar Sync at Acme SSO anytime.',
        },
      ],
      http: {
        method: apiCase === 'write-event' ? 'POST' : 'GET',
        url: 'https://api.calendar.io/v1/events',
        headers: {
          Host: 'api.calendar.io',
          Authorization: `Bearer ${apiCase === 'send-id-token' ? rawIdToken : rawAt}`,
        },
        maskedHeaders: {
          Host: 'api.calendar.io',
          Authorization: `Bearer ${apiCase === 'send-id-token' ? maskedId : maskedAt}`,
        },
        body:
          apiCase === 'write-event'
            ? { title: 'Team Sync', start: '2026-12-10T10:00:00Z' }
            : undefined,
        responseStatus: step4Pending
          ? 'Awaiting decision'
          : apiCase === 'read-events'
            ? '200 OK'
            : apiCase === 'send-id-token'
              ? '401 Unauthorized (invalid_token)'
              : '403 Forbidden (insufficient_scope)',
        responseHeaders: isRefused ? { 'WWW-Authenticate': apiCase === 'send-id-token'
          ? 'Bearer error="invalid_token"' : 'Bearer error="insufficient_scope", scope="calendar.events:write"' } : undefined,
        responseBody: step4Pending
          ? { status: 'awaiting_decision' }
          : apiCase === 'read-events'
            ? { events: ['Standup · 09:30'], scope_used: 'calendar.events:read' }
            : { error: apiCase === 'send-id-token' ? 'invalid_token' : 'insufficient_scope' },
        transportNote: 'Simulated application-layer HTTP over TLS (example data).',
      },
      token: {
        rawToken: apiCase === 'send-id-token' ? rawIdToken : rawAt,
        maskedToken: apiCase === 'send-id-token' ? maskedId : maskedAt,
        isExampleData: true,
        tokenTypeLabel:
          apiCase === 'send-id-token'
            ? 'OIDC ID Token (Wrong Token Sent to API · Example Data)'
            : 'OAuth 2.0 Access Token (at+jwt · Example Data)',
        header: apiCase === 'send-id-token' ? idTokenHeader : atHeader,
        payload: apiCase === 'send-id-token' ? idTokenPayload : atPayload,
        verificationChecks: step4Pending ? undefined : apiChecks,
        receiverRecordsLabel: 'Rules Enforced by Calendar API',
        receiverRecords: {
          trusted_issuer: 'https://sso.acme.io',
          expected_audience: 'https://api.calendar.io',
          scope_for_get_events: 'calendar.events:read',
          scope_for_post_events: 'calendar.events:write',
        },
      },
    };

    // Step 1: Calm 2-actor Passkey Sign-In scene (before Calendar Sync appears)
    if (stepIndex === 0) {
      const nodes: ActorNodeSpec[] = [
        {
          id: 'human-browser',
          role: 'human',
          label: 'Alice (Browser)',
          subtitle: 'Passkey authenticator',
          x: 200,
          y: 315,
          badge: 'HUMAN',
          status: 'active',
          inspector: signInInspector,
        },
        {
          id: 'idp-server',
          role: 'authority',
          label: 'Acme SSO (IdP)',
          subtitle: 'sso.acme.io',
          x: 780,
          y: 315,
          badge: 'SESSION COOKIE',
          status: 'verified',
          vault: { label: 'OIDC Signing Key', locked: true },
          inspector: signInInspector,
        },
      ];
      const edges: EdgeSpec[] = [
        {
          id: 'oauth-0-signin',
          from: 'human-browser',
          to: 'idp-server',
          status: 'active',
          label: 'Passkey sign-in → SSO browser session',
          inspector: signInInspector,
        },
      ];
      const exchanges: StationaryExchangeRow[] = [
        {
          id: 'ex-ch3-signin',
          edgeId: 'oauth-0-signin',
          sender: 'Alice (Browser)',
          receiver: 'Acme SSO',
          operation: 'Passkey sign-in',
          verdictLabel: 'Session active',
          verdictTone: 'allowed',
          inspector: signInInspector,
        },
      ];
      return {
        nodes,
        edges,
        packets: [],
        exchanges,
        metrics: [
          { label: 'Step', value: 'Direct IdP Sign-In', tone: 'accent' },
          { label: 'Browser Session', value: 'sso.acme.io cookie', tone: 'good' },
        ],
        focusedMiniScene: {
          title: 'Step 1 · Human sign-in',
          actors: [
            { label: 'Alice', role: 'human', badge: 'Passkey' },
            { label: 'Acme SSO', role: 'authority', badge: 'Session cookie' },
          ],
          arrowLabel: 'Direct passkey sign-in',
          verdictLabel: 'Session active',
          verdictTone: 'allowed',
        },
        defaultInspector: signInInspector,
      };
    }

    // 4-actor OAuth / OIDC stage for Steps 2–5
    const nodes: ActorNodeSpec[] = [
      {
        id: 'human-browser',
        role: 'human',
        label: 'Alice (Browser)',
        subtitle: antiPattern ? 'Types master password!' : 'SSO session active',
        x: 165,
        y: 185,
        badge: antiPattern ? 'EXPOSED' : 'SSO SESSION',
        status: antiPattern ? 'compromised' : stepIndex === 1 ? 'active' : 'normal',
      },
      {
        id: 'client-app',
        role: 'client',
        label: 'Calendar Sync App',
        subtitle: 'calendar-sync.app',
        x: 165,
        y: 465,
        badge: antiPattern ? 'STORES PASSWORD' : 'DELEGATED APP',
        status: antiPattern ? 'compromised' : stepIndex >= 2 ? 'active' : 'normal',
        vault: antiPattern
          ? undefined
          : {
              label: 'PKCE Verifier',
              locked: true,
              signingActive: stepIndex === 2,
            },
      },
      {
        id: 'idp-server',
        role: 'authority',
        label: 'Acme SSO (IdP / AS)',
        subtitle: 'sso.acme.io',
        x: 560,
        y: 185,
        badge: antiPattern ? 'MFA MAY APPLY' : 'OIDC + OAUTH',
        status: antiPattern ? 'muted' : stepIndex <= 2 ? 'active' : 'normal',
        vault: {
          label: 'OIDC Signing Key',
          locked: true,
          signingActive: !antiPattern && stepIndex === 2,
        },
      },
      {
        id: 'resource-api',
        role: 'resource',
        label: 'Calendar API',
        subtitle: 'api.calendar.io',
        x: 840,
        y: 465,
        badge: antiPattern
          ? 'NO APP SCOPE'
          : isStep4
            ? apiVerdictLabel.toUpperCase()
            : 'scope: read',
        status: antiPattern
          ? 'compromised'
          : isStep4
            ? step4Pending
              ? 'active'
              : isRefused
                ? 'blocked'
                : 'verified'
            : stepIndex === 4
              ? 'verified'
              : 'normal',
      },
    ];

    if (antiPattern) {
      const pwInspector: InspectorTargetData = {
        id: 'ch3-password-anti',
        kind: 'packet',
        title: 'Password sharing anti-pattern',
        subtitle: 'App collects Alice’s raw password — no per-app scope',
        senderLabel: 'Alice',
        receiverLabel: 'Calendar Sync',
        verdictLabel: 'Password disclosed',
        verdictTone: 'compromised',
        verdictSentence:
          'Handing over Alice’s raw password exposes a reusable sign-in secret. MFA may still be required, and Alice cannot withdraw just this copy.',
        summary:
          'Delegation lets Alice authorize one app without sharing her sign-in secret.',
        whyItMatters:
          'Delegated consent keeps third-party apps bounded to one revocable scope without exposing Alice’s sign-in credential.',
        token: {
          rawToken: 'alice@acme.io : ••••••••••••',
          isExampleData: true,
          tokenTypeLabel: 'Raw Master Password (Anti-Pattern)',
          opaquePreview: {
            scope_limit: 'No separate app scope',
            mfa: 'Sign-in may require another factor',
            revoke_one_app: 'Rotate the exposed password at the issuer',
          },
        },
      };

      const edges: EdgeSpec[] = [
        {
          id: 'anti-1',
          from: 'human-browser',
          to: 'client-app',
          status: 'compromised',
          label: 'Raw master password',
          inspector: pwInspector,
        },
      ];

      return {
        nodes,
        edges,
        packets: [
          {
            id: 'pkt-ch3-anti',
            edgeId: 'anti-1',
            kind: 'static_key',
            label: 'Raw Password',
            ttlLabel: 'no exp',
            status: 'compromised',
            inspector: pwInspector,
          },
        ],
        exchanges: [
          {
            id: 'ex-ch3-anti',
            edgeId: 'anti-1',
            sender: 'Alice',
            receiver: 'Calendar Sync',
            operation: 'Hand over reusable password',
            verdictLabel: 'Over-privileged',
            verdictTone: 'compromised',
            inspector: pwInspector,
          },
        ],
        comparison,
        metrics: [
          { label: 'Credential Shared', value: 'Master Password', tone: 'danger' },
          { label: 'Scope Boundary', value: 'No app-specific scope', tone: 'danger' },
        ],
        focusedMiniScene: {
          title: 'Password anti-pattern',
          actors: [
            { label: 'Alice', role: 'human', badge: 'Password' },
            { label: 'Calendar Sync', role: 'client', badge: 'Knows password' },
          ],
          arrowLabel: 'Raw master password shared',
          verdictLabel: 'Over-privileged',
          verdictTone: 'compromised',
        },
        defaultInspector: pwInspector,
      };
    }

    const edges: EdgeSpec[] = [
      {
        id: 'oauth-1-consent',
        from: 'human-browser',
        to: 'idp-server',
        status: stepIndex === 1 ? 'active' : 'idle',
        label: stepIndex === 1 ? 'Approve calendar.events:read' : undefined,
        inspector: authCodeInspector,
      },
      {
        id: 'oauth-2-redirect',
        from: 'idp-server',
        to: 'client-app',
        curveOffset: -45,
        dashed: true,
        status: stepIndex === 1 ? 'verified' : 'idle',
        label: stepIndex === 1 ? 'Redirect: 60s code' : undefined,
        inspector: authCodeInspector,
      },
      {
        id: 'oauth-3-exchange',
        from: 'client-app',
        to: 'idp-server',
        curveOffset: -20,
        status: stepIndex === 2 ? 'active' : 'idle',
        label: stepIndex === 2 ? 'POST /oauth/token' : undefined,
        inspector: tokenExchange,
      },
      {
        id: 'oauth-4-api',
        from: 'client-app',
        to: 'resource-api',
        status:
          stepIndex >= 3
            ? step4Pending
              ? 'active'
              : isRefused
                ? 'blocked'
                : 'verified'
            : 'idle',
        label:
          stepIndex >= 3
            ? step4Pending
              ? 'POST /v1/events · scope: read'
              : `${apiCase === 'write-event' ? 'POST' : 'GET'} /v1/events · ${apiVerdictLabel}`
            : undefined,
        inspector: apiInspector,
      },
      {
        id: 'oauth-jwks',
        from: 'idp-server',
        to: 'resource-api',
        dashed: true,
        status: stepIndex >= 3 ? 'verified' : 'mesh-bg',
        label: stepIndex >= 3 ? 'SSO JWKS' : undefined,
        inspector: apiInspector,
      },
    ];

    const packets: PacketSpec[] = [];
    const exchanges: StationaryExchangeRow[] = [];

    if (stepIndex === 1) {
      packets.push({
        id: 'pkt-ch3-code',
        edgeId: 'oauth-2-redirect',
        kind: 'auth_code',
        label: 'Auth Code',
        ttlLabel: '60s',
        ttlProgress: 0.45,
        inspector: authCodeInspector,
      });
      exchanges.push({
        id: 'ex-ch3-code',
        edgeId: 'oauth-2-redirect',
        sender: 'Acme SSO',
        receiver: 'Calendar Sync',
        operation: 'Consent → 60s Auth Code',
        verdictLabel: 'PKCE bound',
        verdictTone: 'allowed',
        inspector: authCodeInspector,
      });
    } else if (stepIndex === 2) {
      exchanges.push({ id: 'ex-ch3-redeem', edgeId: 'oauth-3-exchange', sender: 'Calendar Sync', receiver: 'Acme SSO', operation: 'Redeem code + verifier', verdictLabel: '200 · Issued both tokens', verdictTone: 'allowed', inspector: tokenExchange });
      edges.push(
        {
          id: 'oauth-3-return-id',
          from: 'idp-server',
          to: 'client-app',
          curveOffset: 48,
          status: 'active',
          inspector: idTokenInspector,
        },
        {
          id: 'oauth-3-return-at',
          from: 'idp-server',
          to: 'client-app',
          curveOffset: 105,
          status: 'verified',
          inspector: issuedAccess,
        }
      );
      packets.push(
        {
          id: 'pkt-ch3-id',
          edgeId: 'oauth-3-return-id',
          kind: 'id_token',
          label: 'ID Token',
          ttlLabel: '1h',
          delay: 0.05,
          inspector: idTokenInspector,
        },
        {
          id: 'pkt-ch3-at',
          edgeId: 'oauth-3-return-at',
          kind: 'bearer_token',
          label: 'Access JWT',
          ttlLabel: '1h',
          delay: 0.45,
          inspector: issuedAccess,
        }
      );
      exchanges.push(
        {
          id: 'ex-ch3-id',
          edgeId: 'oauth-3-return-id',
          sender: 'Acme SSO',
          receiver: 'Calendar Sync',
          operation: 'ID Token (aud: app)',
          verdictLabel: 'Who signed in',
          verdictTone: 'info',
          inspector: idTokenInspector,
        },
        {
          id: 'ex-ch3-at',
          edgeId: 'oauth-3-return-at',
          sender: 'Acme SSO',
          receiver: 'Calendar Sync',
          operation: 'Access Token (aud: API)',
          verdictLabel: 'Read-only API',
          verdictTone: 'allowed',
          inspector: issuedAccess,
        }
      );
    } else {
      packets.push({
        id: `pkt-ch3-api-${apiCase}-${step4Pending}`,
        edgeId: 'oauth-4-api',
        kind: apiCase === 'send-id-token' ? 'id_token' : 'bearer_token',
        label:
          apiCase === 'send-id-token'
            ? 'ID Token'
            : apiCase === 'write-event'
              ? 'scope: read'
              : 'Access JWT',
        ttlLabel: '1h',
        status: step4Pending ? 'normal' : isRefused ? 'blocked' : 'verified',
        inspector: apiInspector,
      });
      exchanges.push({
        id: `ex-ch3-api-${apiCase}-${step4Pending}`,
        edgeId: 'oauth-4-api',
        sender: 'Calendar Sync',
        receiver: 'Calendar API',
        operation: apiCase === 'write-event' ? 'POST /v1/events' : 'GET /v1/events',
        verdictLabel: apiVerdictLabel,
        verdictTone: step4Pending ? 'pending' : isRefused ? 'refused' : 'allowed',
        inspector: apiInspector,
      });
    }

    return {
      nodes,
      edges,
      packets,
      exchanges,
      comparison: stepIndex >= 2 ? comparison : undefined,
      metrics: isStep4
        ? [
            { label: 'Approved Scope', value: 'calendar.events:read', tone: 'accent' },
            {
              label: 'Calendar API Verdict',
              value: apiVerdictLabel,
              tone: step4Pending ? 'warn' : isRefused ? 'danger' : 'good',
            },
          ]
        : [
            { label: 'Password Shared', value: 'None', tone: 'good' },
            { label: 'Delegated Scope', value: 'calendar.events:read', tone: 'accent' },
          ],
      focusedMiniScene: {
        title: isStep4 ? 'Delegated API decision' : 'OAuth 2.0 + OIDC flow',
        actors: [
          { label: 'Calendar Sync', role: 'client', badge: 'App' },
          {
            label: 'Calendar API',
            role: 'resource',
            badge: isStep4 ? apiVerdictLabel : 'Verifier',
          },
        ],
        arrowLabel:
          isStep4 && apiCase === 'write-event'
            ? 'POST /v1/events (scope: read)'
            : 'GET /v1/events',
        verdictLabel: isStep4 ? apiVerdictLabel : 'Scoped',
        verdictTone: isStep4
          ? step4Pending
            ? 'pending'
            : isRefused
              ? 'refused'
              : 'allowed'
          : 'allowed',
      },
      defaultInspector: exchanges[0]?.inspector ?? apiInspector,
    };
  },
};
