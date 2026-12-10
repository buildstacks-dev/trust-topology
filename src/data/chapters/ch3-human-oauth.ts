import type {
  ActorNodeSpec,
  ChapterDefinition,
  EdgeSpec,
  InspectorTargetData,
  PacketSpec,
  ResolvedScene,
} from '../../lib/sceneTypes';
import { buildSimulatedJwt } from '../../lib/tokenGenerator';

export interface Ch3State extends Record<string, unknown> {
  passwordAntiPattern: boolean;
  tokenFocus: 'access_token' | 'id_token';
}

export const ch3HumanOAuth: ChapterDefinition<Ch3State> = {
  id: 'ch3-human-oauth',
  number: 3,
  shortTitle: 'OAuth & OIDC',
  title: 'Human Identity — OAuth 2.0 & OIDC Delegation',
  subtitle:
    'Letting an app act on behalf of a human without ever seeing their password.',
  track: 'human-identity',
  trackLabel: 'Human Identity • Delegated Consent',
  implemented: true,
  initialState: {
    passwordAntiPattern: false,
    tokenFocus: 'access_token',
  },
  steps: [
    {
      id: 'ch3-step-1',
      title: '1. Redirect to IdP & Granular Consent',
      explanation:
        'Calendar Sync redirects Alice’s browser to Acme SSO with a PKCE code_challenge. Alice logs in directly at the IdP and approves read-only calendar access—the app never sees her password.',
      architectNote:
        'PKCE (RFC 7636) hashes a one-time random verifier so even if an attacker intercepts the redirect code, they cannot exchange it.',
    },
    {
      id: 'ch3-step-2',
      title: '2. Front-Channel Authorization Code',
      explanation:
        'Acme SSO redirects Alice’s browser back to the app with a 60-second, single-use Authorization Code. By itself in browser history or logs, this code grants zero API access.',
      architectNote:
        'Keeping real tokens off browser URL redirects eliminates front-channel URL leakage (why OAuth 2.1 deprecated the legacy Implicit flow).',
    },
    {
      id: 'ch3-step-3',
      title: '3. Back-Channel PKCE Exchange (OIDC + OAuth)',
      explanation:
        'The app exchanges the Authorization Code + PKCE code_verifier at POST /oauth/token. Acme SSO returns two distinct tokens: an ID Token (who Alice is) and an Access Token (API capability).',
      architectNote:
        'Toggle "Inspect Token" below to compare why the ID Token’s aud is the Client App while the Access Token’s aud is the Calendar API.',
    },
    {
      id: 'ch3-step-4',
      title: '4. Scoped API Call on Behalf of Alice',
      explanation:
        'Calendar Sync calls GET /v1/events using the 1-hour Access Token. The Calendar API verifies Acme SSO’s signature and enforces scope: calendar:read—Alice can revoke the app anytime.',
      architectNote:
        'Toggle "Password Anti-Pattern" below to see what happens when third-party apps ask for raw user passwords instead of OAuth delegation.',
    },
  ],
  controls: [
    {
      id: 'passwordAntiPattern',
      type: 'toggle',
      label: 'Show Password Anti-Pattern vs. OAuth',
      activeLabel: 'Password Anti-Pattern Active (Back to OAuth)',
      variant: 'danger',
    },
    {
      id: 'tokenFocus',
      type: 'segmented',
      label: 'Inspect Token in X-Ray (OIDC vs. OAuth)',
      options: [
        { value: 'access_token', label: 'Access Token (OAuth)' },
        { value: 'id_token', label: 'ID Token (OIDC)' },
      ],
    },
  ],
  onStepEnter: (stepIndex, prev) => {
    if (stepIndex === 2) {
      return { ...prev, passwordAntiPattern: false };
    }
    return { ...prev, passwordAntiPattern: false };
  },
  resolveScene: (state, stepIndex): ResolvedScene => {
    const antiPattern = Boolean(state.passwordAntiPattern);
    const tokenFocus =
      state.tokenFocus === 'id_token' ? 'id_token' : 'access_token';

    const idTokenHeader = { alg: 'RS256', typ: 'JWT', kid: 'sso-oidc-2026' };
    const idTokenPayload = {
      iss: 'https://sso.acme.io',
      sub: 'user_alice_94a1',
      aud: 'client_calendar_sync_app',
      email: 'alice@acme.io',
      amr: ['webauthn', 'mfa'],
      iat: 1775600000,
      exp: 1775603600,
    };
    const rawIdToken = buildSimulatedJwt(idTokenHeader, idTokenPayload, 'oidc');

    const accessTokenHeader = {
      alg: 'RS256',
      typ: 'at+jwt',
      kid: 'sso-oidc-2026',
    };
    const accessTokenPayload = {
      iss: 'https://sso.acme.io',
      sub: 'user_alice_94a1',
      aud: 'https://api.calendar.io',
      client_id: 'client_calendar_sync_app',
      scope: 'calendar.events:read',
      iat: 1775600000,
      exp: 1775603600,
    };
    const rawAccessToken = buildSimulatedJwt(
      accessTokenHeader,
      accessTokenPayload,
      'oauth-at'
    );

    const idTokenInspector: InspectorTargetData = {
      id: 'ch3-id-token',
      kind: 'packet',
      rfc: 'OpenID Connect Core 1.0',
      title: 'OIDC ID Token (Proof of Human Authentication)',
      subtitle: 'Consumed by Calendar Sync App • Never sent to Resource APIs',
      summary:
        'A signed digital passport telling the Client App who just logged in (sub, email, amr). Notice aud equals the Client App ID—never the Calendar API.',
      whyItMatters:
        'If an app mistakenly sends its ID Token to an external API, a malicious API could replay that token to impersonate the user elsewhere (audience confusion).',
      token: {
        rawToken: rawIdToken,
        tokenTypeLabel: 'OIDC ID Token (RS256 JWT)',
        header: idTokenHeader,
        payload: idTokenPayload,
        claimAnnotations: [
          {
            claim: 'aud',
            label: 'Audience = Client App',
            whyItMatters:
              'ID Tokens are meant strictly for client_calendar_sync_app to establish a UI session—not for calling Resource APIs.',
            highlight: 'warn',
          },
          {
            claim: 'amr',
            label: 'Auth Methods Reference',
            whyItMatters:
              'Proves Alice authenticated with WebAuthn passkey + MFA at the IdP without the app touching credentials.',
            highlight: 'good',
          },
        ],
      },
    };

    const accessTokenInspector: InspectorTargetData = {
      id: 'ch3-access-token',
      kind: 'packet',
      rfc: 'RFC 6749 / RFC 9068',
      title: 'OAuth 2.0 Access Token (Delegated Capability)',
      subtitle: 'Consumed by Calendar Resource API • Scoped to calendar.events:read',
      summary:
        'Authorizes client_calendar_sync_app to read Alice’s calendar events for 1 hour—and nothing else (cannot read email, change password, or delete events).',
      whyItMatters:
        'Separates human authentication (handled once at SSO) from least-privilege API delegation.',
      http: {
        method: 'GET',
        url: 'https://api.calendar.io/v1/events?from=today',
        headers: {
          Host: 'api.calendar.io',
          Authorization: `Bearer ${rawAccessToken}`,
        },
        responseStatus: '200 OK',
        responseBody: {
          delegated_user: 'user_alice_94a1',
          acting_client: 'client_calendar_sync_app',
          enforced_scope: 'calendar.events:read',
        },
      },
      token: {
        rawToken: rawAccessToken,
        tokenTypeLabel: 'OAuth 2.0 JWT Access Token (at+jwt)',
        header: accessTokenHeader,
        payload: accessTokenPayload,
        claimAnnotations: [
          {
            claim: 'aud',
            label: 'Audience = Calendar API',
            whyItMatters:
              'Locked to https://api.calendar.io—cannot be replayed against Alice’s payroll or email APIs.',
            highlight: 'good',
          },
          {
            claim: 'scope',
            label: 'Least-Privilege Consent',
            whyItMatters:
              'Restricts the app to read-only calendar events even though Alice herself owns full admin rights.',
            highlight: 'good',
          },
          {
            claim: 'client_id',
            label: 'Delegated Actor App',
            whyItMatters:
              'Lets audit logs distinguish Alice acting directly vs. Calendar Sync acting on her behalf.',
            highlight: 'good',
          },
        ],
      },
    };

    const comparison = {
      title: 'ID Token (OIDC) vs. Access Token (OAuth 2.0)',
      columns: [
        {
          key: 'id_token',
          label: 'ID Token (OIDC)',
          highlight: tokenFocus === 'id_token',
        },
        {
          key: 'access_token',
          label: 'Access Token (OAuth)',
          highlight: tokenFocus === 'access_token',
        },
      ],
      rows: [
        {
          dimension: 'Question Answered',
          values: {
            id_token: 'Who logged in?',
            access_token: 'What API actions are allowed?',
          },
        },
        {
          dimension: 'Audience (aud)',
          values: {
            id_token: 'Client App ID',
            access_token: 'Resource API URI',
          },
        },
        {
          dimension: 'Intended Consumer',
          values: {
            id_token: 'Client App reads claims',
            access_token: 'Resource API verifies token',
          },
        },
        {
          dimension: 'Wire Format',
          values: {
            id_token: 'Always Signed JWT',
            access_token: 'JWT (RFC 9068) or Opaque',
          },
        },
      ],
    };

    const nodes: ActorNodeSpec[] = [
      {
        id: 'human-browser',
        role: 'human',
        label: 'Alice (Browser)',
        subtitle: 'alice@acme.io',
        x: 165,
        y: 185,
        badge: antiPattern ? 'EXPOSED' : 'PASSKEY MFA',
        status: antiPattern ? 'compromised' : stepIndex <= 1 ? 'active' : 'normal',
        inspector: {
          id: 'ch3-node-alice',
          kind: 'node',
          title: 'Resource Owner: Alice (Browser)',
          subtitle: 'Human principal delegating subset of permissions',
          summary: antiPattern
            ? 'In the pre-OAuth password anti-pattern, Alice types her master password directly into a third-party app form.'
            : 'Alice authenticates only on sso.acme.io using her WebAuthn passkey and approves a scoped consent prompt.',
          whyItMatters:
            'Humans should authenticate only at their trusted Identity Provider domain—never hand master secrets to third-party apps.',
        },
      },
      {
        id: 'client-app',
        role: 'client',
        label: 'Calendar Sync App',
        subtitle: 'calendar-sync.app',
        x: 165,
        y: 465,
        badge: antiPattern ? 'STORES PASSWORD' : 'DELEGATED APP',
        status: antiPattern
          ? 'compromised'
          : stepIndex >= 2
            ? 'active'
            : 'normal',
        vault: antiPattern
          ? undefined
          : {
              label: 'PKCE Verifier',
              locked: true,
              signingActive: stepIndex === 2,
            },
        inspector: {
          id: 'ch3-node-app',
          kind: 'node',
          rfc: 'RFC 7636 (PKCE)',
          title: 'OAuth Client Application (calendar-sync.app)',
          subtitle: 'Acts on behalf of Alice without storing her credentials',
          summary:
            'Generates a random one-time PKCE code_verifier per login flow and exchanges the Authorization Code over a mutually authenticated TLS back-channel.',
          whyItMatters:
            'If calendar-sync.app is breached, attackers only get revocable, calendar-read tokens—never Alice’s master corporate password.',
        },
      },
      {
        id: 'idp-server',
        role: 'authority',
        label: 'Acme SSO (IdP / AS)',
        subtitle: 'sso.acme.io',
        x: 560,
        y: 185,
        badge: antiPattern ? 'BYPASSED MFA' : 'OIDC + OAUTH',
        status: antiPattern ? 'muted' : stepIndex <= 2 ? 'active' : 'normal',
        vault: {
          label: 'OIDC Signing Key',
          locked: true,
          signingActive: !antiPattern && stepIndex === 2,
        },
        inspector: {
          id: 'ch3-node-idp',
          kind: 'node',
          title: 'Identity Provider & Authorization Server',
          subtitle: 'Enforces MFA, hosts consent UI, mints ID + Access Tokens',
          summary:
            'Centralizes human login (passkeys/MFA/anomaly detection) and records per-app consent grants that Alice or IT admins can revoke instantly.',
          whyItMatters:
            'Upgrading authentication (e.g., rolling out phishing-resistant FIDO2 passkeys) protects every connected app simultaneously.',
        },
      },
      {
        id: 'resource-api',
        role: 'resource',
        label: 'Calendar Resource API',
        subtitle: 'api.calendar.io',
        x: 835,
        y: 465,
        badge: antiPattern ? 'FULL ADMIN ACCESS' : 'scope: read',
        status: antiPattern
          ? 'compromised'
          : stepIndex === 3
            ? 'verified'
            : 'normal',
        inspector: {
          id: 'ch3-node-api',
          kind: 'node',
          title: 'Calendar Resource Server (api.calendar.io)',
          subtitle: 'Verifies Access Token aud + calendar.events:read scope',
          summary:
            'Validates the Access Token signature via Acme SSO’s JWKS and restricts execution strictly to granted scopes.',
          whyItMatters:
            'The Resource API never accepts ID Tokens or user passwords—only audience-restricted Access Tokens.',
        },
      },
    ];

    if (antiPattern) {
      const passwordLeakInspector: InspectorTargetData = {
        id: 'ch3-pkt-password-antipattern',
        kind: 'packet',
        title: 'Password Scraping Anti-Pattern (Pre-OAuth)',
        subtitle: 'Third-party app collects and stores Alice’s raw password',
        summary:
          'Before OAuth, apps asked users for their raw email/banking passwords ("import contacts by entering your Gmail password").',
        whyItMatters:
          '4 fatal flaws: (1) unconstrained full-account blast radius, (2) breaks hardware MFA/passkeys, (3) revoking 1 app requires changing your master password everywhere, (4) 3rd-party DB breach leaks your master credential.',
        http: {
          method: 'POST',
          url: 'https://api.calendar.io/legacy-login',
          headers: {
            Authorization: 'Basic YWxpY2VAYWNtZS5pbzpTdXBlclNlY3JldFBhc3Mh',
          },
          responseStatus: '200 OK (Unrestricted Master Session!)',
          responseBody: {
            access_level: 'FULL_ACCOUNT_OWNER',
            can_delete_account: true,
            can_read_payroll_and_mail: true,
            audit_actor: 'indistinguishable from Alice',
          },
        },
        token: {
          rawToken: 'alice@acme.io : SuperSecretPass!',
          tokenTypeLabel: 'Raw Master Password (Shared Credential)',
          opaquePreview: {
            stored_in_3rd_party_db: true,
            scope_restriction: 'NONE (Full Owner)',
            mfa_compatible: false,
            revocation_cost: 'Rotate master password across all apps',
          },
          claimAnnotations: [
            {
              claim: 'scope_restriction',
              label: 'All-or-Nothing Access',
              whyItMatters:
                'A calendar widget holding your password can also read private emails, transfer funds, or lock you out.',
              highlight: 'danger',
            },
          ],
        },
      };

      const edges: EdgeSpec[] = [
        {
          id: 'anti-1',
          from: 'human-browser',
          to: 'client-app',
          status: 'compromised',
          label: '1. Hands Over Master Password!',
          inspector: passwordLeakInspector,
        },
        {
          id: 'anti-2',
          from: 'client-app',
          to: 'resource-api',
          status: 'compromised',
          label: '2. Replays Raw Password (Unscoped)',
          inspector: passwordLeakInspector,
        },
      ];

      const packets: PacketSpec[] = [
        {
          id: 'pkt-anti-pw-1',
          edgeId: 'anti-1',
          kind: 'static_key',
          label: 'Raw Password',
          ttlLabel: '∞',
          status: 'compromised',
          inspector: passwordLeakInspector,
        },
        {
          id: 'pkt-anti-pw-2',
          edgeId: 'anti-2',
          kind: 'static_key',
          label: 'Impersonate Alice',
          ttlLabel: '∞',
          status: 'compromised',
          delay: 0.45,
          inspector: passwordLeakInspector,
        },
      ];

      return {
        nodes,
        edges,
        packets,
        comparison,
        metrics: [
          {
            label: 'Credential Shared',
            value: 'Master Password',
            tone: 'danger',
          },
          {
            label: 'Blast Radius',
            value: '100% Account Takeover',
            tone: 'danger',
          },
        ],
        canvasBanner: {
          text: 'ANTI-PATTERN: 3RD-PARTY APP HOLDS RAW PASSWORD (NO SCOPE, BREAKS MFA)',
          tone: 'danger',
        },
        defaultInspector: passwordLeakInspector,
      };
    }

    // Standard OAuth 2.0 + OIDC PKCE Flow
    const authCodeInspector: InspectorTargetData = {
      id: 'ch3-auth-code',
      kind: 'packet',
      rfc: 'RFC 6749 + RFC 7636',
      title: 'Single-Use Authorization Code (PKCE Bound)',
      subtitle: 'Front-channel redirect • TTL: 60s • Bound to S256 challenge',
      summary:
        'A temporary claim check sent through Alice’s browser redirect. Useless to any eavesdropper who lacks the Client App’s secret in-memory PKCE code_verifier.',
      whyItMatters:
        'Bridges the human’s browser session at sso.acme.io back to the Client App safely without exposing Access Tokens in URL bars.',
      http: {
        method: 'GET',
        url: 'https://calendar-sync.app/callback?code=splxlOBeZQQYbYS6WxSbIA&state=xyz987',
        headers: {
          Host: 'calendar-sync.app',
          Referer: 'https://sso.acme.io/',
        },
        responseStatus: '302 Found → Back-Channel Exchange',
      },
      token: {
        rawToken: 'splxlOBeZQQYbYS6WxSbIA',
        tokenTypeLabel: 'Ephemeral Authorization Code',
        opaquePreview: {
          code: 'splxlOBeZQQYbYS6WxSbIA',
          code_challenge_method: 'S256',
          ttl: '60 seconds (single-use)',
          approved_scope: 'openid email calendar.events:read',
        },
        claimAnnotations: [
          {
            claim: 'code_challenge_method',
            label: 'SHA-256 PKCE Binding',
            whyItMatters:
              'Acme SSO will only redeem this code if the caller proves SHA256(code_verifier) == code_challenge.',
            highlight: 'good',
          },
        ],
      },
    };

    const edges: EdgeSpec[] = [
      {
        id: 'oauth-1-consent',
        from: 'human-browser',
        to: 'idp-server',
        status: stepIndex === 0 ? 'active' : 'idle',
        label: stepIndex === 0 ? '1. PKCE Authorize' : undefined,
        inspector: authCodeInspector,
      },
      {
        id: 'oauth-2-redirect',
        from: 'idp-server',
        to: 'client-app',
        curveOffset: -45,
        dashed: true,
        status: stepIndex === 1 ? 'active' : 'idle',
        label: stepIndex === 1 ? '2. Redirect (60s code)' : undefined,
        inspector: authCodeInspector,
      },
      {
        id: 'oauth-3-exchange',
        from: 'client-app',
        to: 'idp-server',
        curveOffset: -20,
        status: stepIndex === 2 ? 'active' : 'idle',
        label: stepIndex === 2 ? '3. POST /oauth/token' : undefined,
        inspector:
          tokenFocus === 'id_token' ? idTokenInspector : accessTokenInspector,
      },
      {
        id: 'oauth-4-api',
        from: 'client-app',
        to: 'resource-api',
        status: stepIndex === 3 ? 'verified' : 'idle',
        label:
          stepIndex === 3 ? '4. GET /v1/events (Bearer JWT)' : undefined,
        inspector: accessTokenInspector,
      },
      {
        id: 'oauth-jwks',
        from: 'idp-server',
        to: 'resource-api',
        dashed: true,
        status: stepIndex === 3 ? 'verified' : 'mesh-bg',
        label: stepIndex === 3 ? 'JWKS Verify' : undefined,
        inspector: accessTokenInspector,
      },
    ];

    const packets: PacketSpec[] = [];
    if (stepIndex === 0) {
      packets.push({
        id: 'pkt-ch3-consent',
        edgeId: 'oauth-1-consent',
        kind: 'http_request',
        label: 'Consent + S256',
        inspector: authCodeInspector,
      });
    } else if (stepIndex === 1) {
      packets.push({
        id: 'pkt-ch3-code',
        edgeId: 'oauth-2-redirect',
        kind: 'auth_code',
        label: 'Auth Code',
        ttlLabel: '60s',
        ttlProgress: 0.45,
        inspector: authCodeInspector,
      });
    } else if (stepIndex === 2) {
      edges.push({
        id: 'oauth-3-return-id',
        from: 'idp-server',
        to: 'client-app',
        curveOffset: 48,
        status: 'active',
        inspector: idTokenInspector,
      });
      edges.push({
        id: 'oauth-3-return-at',
        from: 'idp-server',
        to: 'client-app',
        curveOffset: 105,
        status: 'verified',
        inspector: accessTokenInspector,
      });
      packets.push({
        id: 'pkt-ch3-id',
        edgeId: 'oauth-3-return-id',
        kind: 'id_token',
        label: 'ID Token',
        ttlLabel: '1h',
        delay: 0.05,
        inspector: idTokenInspector,
      });
      packets.push({
        id: 'pkt-ch3-at',
        edgeId: 'oauth-3-return-at',
        kind: 'bearer_token',
        label: 'Access JWT',
        ttlLabel: '1h',
        delay: 0.35,
        inspector: accessTokenInspector,
      });
    } else {
      packets.push({
        id: 'pkt-ch3-apicall',
        edgeId: 'oauth-4-api',
        kind: 'bearer_token',
        label: 'Access JWT',
        ttlLabel: '1h',
        ttlProgress: 0.82,
        status: 'verified',
        inspector: accessTokenInspector,
      });
    }

    const defaultInspector =
      tokenFocus === 'id_token'
        ? idTokenInspector
        : stepIndex <= 1
          ? authCodeInspector
          : accessTokenInspector;

    return {
      nodes,
      edges,
      packets,
      comparison,
      metrics: [
        {
          label: 'Password Shared',
          value: 'Zero',
          tone: 'good',
        },
        {
          label: 'Delegated Scope',
          value: 'calendar.events:read',
          tone: 'accent',
        },
        {
          label: 'PKCE Binding',
          value: 'S256 Verified',
          tone: 'good',
        },
      ],
      defaultInspector,
    };
  },
};
