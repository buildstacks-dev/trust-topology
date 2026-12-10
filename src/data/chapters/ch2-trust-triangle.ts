import type {
  ActorNodeSpec,
  ChapterDefinition,
  EdgeSpec,
  InspectorTargetData,
  PacketSpec,
  ResolvedScene,
} from '../../lib/sceneTypes';
import { getVerticalColumnLayout } from '../../lib/geometry';
import { buildSimulatedJwt, buildStaticApiKey } from '../../lib/tokenGenerator';
import { getClientName, getServiceName } from './sharedNames';

export interface Ch2State extends Record<string, unknown> {
  clients: number;
  services: number;
  authorityEnabled: boolean;
}

export const ch2TrustTriangle: ChapterDefinition<Ch2State> = {
  id: 'ch2-trust-triangle',
  number: 2,
  shortTitle: 'N+M Trust Triangle',
  title: 'Collapsing N × M Into N + M (The Trust Triangle)',
  subtitle:
    'Separating Authentication from Authorization with one Central Authority.',
  track: 'foundations',
  trackLabel: 'Foundations • Architectural Breakthrough',
  implemented: true,
  initialState: {
    clients: 6,
    services: 6,
    authorityEnabled: false,
  },
  steps: [
    {
      id: 'ch2-step-1',
      title: '1. The Tangled N × M Baseline',
      explanation:
        'Start with 6 clients × 6 services = 36 pairwise secrets. Click "Introduce Authorization Server" (or press Next) to watch a single central authority collapse the spiderweb.',
      architectNote:
        'This exact topological collapse underpins Kerberos KDCs (1988), SAML IdPs, OAuth 2.0 Authorization Servers, and cloud workload identity.',
    },
    {
      id: 'ch2-step-2',
      title: '2. Prove Identity Once (N Links)',
      explanation:
        'The mesh snaps into N + M = 12 trust links. Each client registers one credential with the Authorization Server and proves who it is at /oauth/token.',
      architectNote:
        'Downstream APIs no longer store client secrets or passwords. Onboarding a new client touches only the Authorization Server.',
    },
    {
      id: 'ch2-step-3',
      title: '3. Central Policy & Short-Lived Minting',
      explanation:
        'The Authorization Server evaluates central access policy and mints a 1-hour signed JWT Access Token (aud, scope, exp) sealed with its vaulted private key.',
      architectNote:
        'Notice the locked RSA Signing Key inside the Authorization Server: it signs tokens locally and never leaves the vault.',
    },
    {
      id: 'ch2-step-4',
      title: '4. Stateless Signature Verification (+ M Links)',
      explanation:
        'The client presents the Bearer Token to the Resource Server. The API verifies only the Authority’s public JWKS signature—zero per-client secret lookup required.',
      architectNote:
        'Residual trade-off: this minted Bearer Token acts like cash for 1 hour—if stolen in transit or logs, anyone can replay it (solved in Chapter 6 with DPoP).',
    },
  ],
  controls: [
    {
      id: 'authorityEnabled',
      type: 'toggle',
      label: 'Introduce Authorization Server',
      activeLabel: 'Authorization Server Active (Toggle N×M)',
      variant: 'accent',
    },
    {
      id: 'clients',
      type: 'slider',
      label: 'Clients (N)',
      min: 1,
      max: 20,
      step: 1,
    },
    {
      id: 'services',
      type: 'slider',
      label: 'Services (M)',
      min: 1,
      max: 20,
      step: 1,
    },
  ],
  onStepEnter: (stepIndex, prev) => {
    if (stepIndex === 0) {
      return { ...prev, authorityEnabled: false };
    }
    return { ...prev, authorityEnabled: true };
  },
  resolveScene: (state, stepIndex): ResolvedScene => {
    const N = Math.max(1, Math.min(20, Number(state.clients) || 6));
    const M = Math.max(1, Math.min(20, Number(state.services) || 6));
    const authorityEnabled = Boolean(state.authorityEnabled);

    const directCount = N * M;
    const collapsedCount = N + M;
    const savedPct =
      directCount > collapsedCount
        ? Math.round(((directCount - collapsedCount) / directCount) * 100)
        : 0;

    const clientLayout = getVerticalColumnLayout(N);
    const serviceLayout = getVerticalColumnLayout(M);

    const primaryClient = getClientName(0);
    const primaryService = getServiceName(0);

    const nodes: ActorNodeSpec[] = [];
    const edges: EdgeSpec[] = [];
    const packets: PacketSpec[] = [];

    // Left Column: N Clients
    for (let i = 0; i < N; i++) {
      const cName = getClientName(i);
      nodes.push({
        id: `client-${i}`,
        role: 'client',
        label: cName,
        subtitle:
          clientLayout.density === 'standard'
            ? authorityEnabled
              ? '1 identity → Auth Server'
              : `${M} pairwise keys`
            : undefined,
        x: 155,
        y: clientLayout.ys[i],
        density: clientLayout.density,
        badge: authorityEnabled ? '1 cred' : `${M} keys`,
        status: authorityEnabled && i === 0 ? 'active' : 'normal',
        inspector: {
          id: `ch2-client-${i}`,
          kind: 'node',
          title: `Client Workload: ${cName}`,
          subtitle: authorityEnabled
            ? 'Authenticates only to the Central Authorization Server'
            : `Maintains ${M} separate static keys`,
          summary: authorityEnabled
            ? `${cName} holds just 1 identity credential for auth.acme.internal instead of ${M} service-specific API keys.`
            : `${cName} is coupled directly to all ${M} downstream services.`,
          whyItMatters:
            'Decoupling callers from resource servers reduces per-client secret sprawl from O(M) to O(1).',
        },
      });
    }

    // Center Column: Central Authorization Server (Root of Trust)
    if (authorityEnabled) {
      const isSigningStep = stepIndex === 2 || stepIndex === 0;
      nodes.push({
        id: 'auth-server',
        role: 'authority',
        label: 'Authorization Server',
        subtitle: 'auth.acme.internal',
        x: 500,
        y: 325,
        density: 'standard',
        badge: 'ROOT OF TRUST',
        status: 'active',
        vault: {
          label: 'RSA Signing Key',
          locked: true,
          signingActive: isSigningStep,
        },
        inspector: {
          id: 'ch2-auth-server',
          kind: 'node',
          rfc: 'RFC 6749 / RFC 9068',
          title: 'Authorization Server (Central Authority)',
          subtitle: 'Authenticates N clients • Publishes 1 JWKS for M services',
          summary:
            'The Authorization Server verifies caller identity against central policy and mints short-lived, audience-scoped RS256 Access Tokens.',
          whyItMatters:
            'Collapses N × M pairwise secrets into N client registrations + M public-key trust relationships (N + M).',
          http: {
            method: 'GET',
            url: 'https://auth.acme.internal/.well-known/jwks.json',
            headers: {
              Host: 'auth.acme.internal',
              Accept: 'application/json',
            },
            responseStatus: '200 OK',
            responseBody: {
              keys: [
                {
                  kty: 'RSA',
                  use: 'sig',
                  kid: 'as-key-2026-04',
                  alg: 'RS256',
                  n: '0vx7agoebGcQSuuPiLJXZptN9nndrQmbXEps2aiAFb.....',
                  e: 'AQAB',
                },
              ],
            },
          },
        },
      });
    }

    // Right Column: M Resource Services
    for (let j = 0; j < M; j++) {
      const sName = getServiceName(j);
      const isPrimaryTarget = authorityEnabled && j === 0 && stepIndex >= 3;
      nodes.push({
        id: `service-${j}`,
        role: 'resource',
        label: sName,
        subtitle:
          serviceLayout.density === 'standard'
            ? authorityEnabled
              ? 'trusts AS public JWKS'
              : `${N} local client hashes`
            : undefined,
        x: 845,
        y: serviceLayout.ys[j],
        density: serviceLayout.density,
        badge: authorityEnabled ? '1 JWKS' : `${N} keys`,
        status: isPrimaryTarget ? 'verified' : 'normal',
        inspector: {
          id: `ch2-service-${j}`,
          kind: 'node',
          title: `Resource Server: ${sName}`,
          subtitle: authorityEnabled
            ? 'Verifies 1 Authorization Server JWKS public key'
            : `Stores ${N} static client secrets`,
          summary: authorityEnabled
            ? `${sName} stores zero client secrets. It caches the Authorization Server's public JWKS and validates incoming JWT signatures and aud/scope claims statelessly.`
            : `${sName} must maintain a local secret entry for every caller.`,
          whyItMatters:
            'Onboarding 1,000 new clients requires zero config or database writes on this microservice.',
        },
      });
    }

    // Prepare realistic minted JWT for X-Ray inspection
    const jwtHeader = {
      alg: 'RS256',
      typ: 'at+jwt',
      kid: 'as-key-2026-04',
    };
    const jwtPayload = {
      iss: 'https://auth.acme.internal',
      sub: `client:${primaryClient}`,
      aud: `https://${primaryService}.internal`,
      scope: 'orders:read orders:write',
      iat: 1775600000,
      exp: 1775603600,
      jti: 'tok_9f82c41b7e10',
    };
    const rawJwt = buildSimulatedJwt(jwtHeader, jwtPayload);

    const authRequestInspector: InspectorTargetData = {
      id: 'ch2-pkt-authn',
      kind: 'packet',
      rfc: 'RFC 6749 §4.4',
      title: `Step 1: Identity Proof (${primaryClient} → AS)`,
      subtitle: 'POST /oauth/token — Authenticate once at the hub',
      summary: `${primaryClient} authenticates directly to the Authorization Server and requests a scoped token for ${primaryService}.`,
      whyItMatters:
        'The client never shares its long-lived identity credential with any downstream microservice.',
      http: {
        method: 'POST',
        url: 'https://auth.acme.internal/oauth/token',
        headers: {
          Host: 'auth.acme.internal',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `grant_type=client_credentials&client_id=${primaryClient}&audience=https://${primaryService}.internal&scope=orders:read+orders:write`,
        responseStatus: '200 OK',
        responseBody: {
          access_token: `${rawJwt.slice(0, 36)}...`,
          token_type: 'Bearer',
          expires_in: 3600,
          scope: 'orders:read orders:write',
        },
      },
      token: {
        tokenTypeLabel: 'Token Endpoint Request Parameters',
        opaquePreview: {
          grant_type: 'client_credentials',
          client_id: primaryClient,
          target_audience: `https://${primaryService}.internal`,
          requested_scope: 'orders:read orders:write',
        },
        claimAnnotations: [
          {
            claim: 'target_audience',
            label: 'Audience Downscoping',
            whyItMatters:
              'Binds the resulting token specifically to orders-api so another service cannot replay it against ledger-db.',
            highlight: 'good',
          },
        ],
      },
    };

    const mintedJwtInspector: InspectorTargetData = {
      id: 'ch2-pkt-jwt',
      kind: 'packet',
      rfc: 'RFC 9068',
      title: 'Short-Lived Signed Access Token (at+jwt)',
      subtitle: `Minted by AS • Scoped to ${primaryService} • TTL: 1h`,
      summary:
        'A cryptographically signed JWT carrying who the caller is (sub), which API may accept it (aud), what actions are allowed (scope), and when it expires (exp).',
      whyItMatters:
        'Resource servers verify this token offline in microseconds using the Authorization Server’s public key—no N × M secret database needed.',
      http: {
        method: 'GET',
        url: `https://${primaryService}.internal/v1/orders`,
        headers: {
          Host: `${primaryService}.internal`,
          Authorization: `Bearer ${rawJwt}`,
        },
        responseStatus: '200 OK (JWKS Signature Verified)',
        responseBody: {
          verified_issuer: 'https://auth.acme.internal',
          verified_sub: `client:${primaryClient}`,
          granted_scopes: ['orders:read', 'orders:write'],
          client_db_lookup_required: false,
        },
      },
      token: {
        rawToken: rawJwt,
        tokenTypeLabel: 'JWT Access Token (RS256 Asymmetric Signature)',
        header: jwtHeader,
        payload: jwtPayload,
        claimAnnotations: [
          {
            claim: 'iss',
            label: 'Trusted Issuer',
            whyItMatters:
              'Identifies the single Central Authority that authenticated the caller and signed this token.',
            highlight: 'good',
          },
          {
            claim: 'sub',
            label: 'Authenticated Principal',
            whyItMatters:
              'Tells orders-api which specific workload is calling without orders-api storing its credentials.',
            highlight: 'good',
          },
          {
            claim: 'aud',
            label: 'Intended Resource Audience',
            whyItMatters:
              'orders-api rejects any token whose aud claim does not match https://orders-api.internal.',
            highlight: 'good',
          },
          {
            claim: 'exp',
            label: '1-Hour Expiration Window',
            whyItMatters:
              'Bounds blast radius to 3600s instead of an infinite static API key.',
            highlight: 'warn',
          },
          {
            claim: 'kid',
            label: 'JWKS Key Identifier',
            whyItMatters:
              'Lets the Resource Server pick the exact public key from /.well-known/jwks.json for seamless key rotation.',
            highlight: 'good',
          },
        ],
      },
    };

    if (!authorityEnabled) {
      // Direct N x M mesh mode for live comparison
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < M; j++) {
          const isDemo = i === 0 && j === 0;
          edges.push({
            id: `direct-${i}-${j}`,
            from: `client-${i}`,
            to: `service-${j}`,
            status: isDemo ? 'active' : 'mesh-bg',
          });
        }
      }

      const staticKey = buildStaticApiKey(primaryClient, primaryService);
      const directInspector: InspectorTargetData = {
        id: 'ch2-direct-pkt',
        kind: 'packet',
        title: `Direct Static Key (${primaryClient} → ${primaryService})`,
        subtitle: `1 of ${directCount} pairwise static secrets`,
        summary:
          'Before introducing an Authorization Server, every client-service pair requires its own pre-shared static secret.',
        whyItMatters: `At ${N} × ${M}, you manage ${directCount} secrets instead of ${collapsedCount} hub-and-spoke trust links.`,
        http: {
          method: 'GET',
          url: `https://${primaryService}.internal/v1/orders`,
          headers: {
            Host: `${primaryService}.internal`,
            Authorization: `ApiKey ${staticKey}`,
          },
          responseStatus: '200 OK',
        },
        token: {
          rawToken: staticKey,
          tokenTypeLabel: 'Static Pairwise API Key',
          opaquePreview: {
            direct_mesh_secrets: directCount,
            hub_and_spoke_alternative: collapsedCount,
            ttl: '∞',
          },
        },
      };

      packets.push({
        id: 'ch2-pkt-direct',
        edgeId: 'direct-0-0',
        kind: 'static_key',
        label: staticKey.slice(0, 12),
        ttlLabel: '∞',
        inspector: directInspector,
      });

      return {
        nodes,
        edges,
        packets,
        metrics: [
          {
            label: 'Direct Trust (N × M)',
            value: `${directCount} secrets`,
            tone: directCount > collapsedCount ? 'warn' : 'neutral',
          },
          {
            label: 'Central Authority (N + M)',
            value: `${collapsedCount} links`,
            subvalue: savedPct > 0 ? `saves ${savedPct}%` : undefined,
            tone: 'good',
          },
        ],
        canvasBanner: {
          text: 'DIRECT MESH ACTIVE — TOGGLE AUTHORIZATION SERVER TO COLLAPSE',
          tone: 'warn',
        },
        defaultInspector: directInspector,
      };
    }

    // Hub-and-spoke N + M topology
    for (let i = 0; i < N; i++) {
      const isPrimary = i === 0;
      edges.push({
        id: `spoke-client-${i}`,
        from: `client-${i}`,
        to: 'auth-server',
        curveOffset: isPrimary && stepIndex === 2 ? -22 : 0,
        status: isPrimary && stepIndex <= 2 ? 'active' : 'mesh-bg',
        label: isPrimary && stepIndex === 1 ? '1. POST /oauth/token' : undefined,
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
        label: isPrimary && stepIndex >= 3 ? 'JWKS Public Key Trust' : undefined,
        inspector: isPrimary ? mintedJwtInspector : undefined,
      });
    }

    // Step-specific animated flows showing the Trust Triangle in action
    if (stepIndex <= 1) {
      packets.push({
        id: 'ch2-pkt-step2-auth',
        edgeId: 'spoke-client-0',
        kind: 'http_request',
        label: 'Auth Proof',
        inspector: authRequestInspector,
      });
    } else if (stepIndex === 2) {
      edges.push({
        id: 'mint-return-0',
        from: 'auth-server',
        to: 'client-0',
        curveOffset: 36,
        status: 'active',
        label: '2. Minted JWT (1h)',
        inspector: mintedJwtInspector,
      });
      packets.push({
        id: 'ch2-pkt-step3-mint',
        edgeId: 'mint-return-0',
        kind: 'bearer_token',
        label: 'Access JWT',
        ttlLabel: '1h',
        ttlProgress: 0.9,
        inspector: mintedJwtInspector,
      });
    } else {
      // Step 4: Client calls Resource Server directly with the minted Bearer Token!
      const avgTopY = (clientLayout.ys[0] + serviceLayout.ys[0]) / 2;
      const safeTriangleOffset = (195 - avgTopY) / 0.75;
      edges.push({
        id: 'triangle-call-0-0',
        from: 'client-0',
        to: 'service-0',
        curveOffset: safeTriangleOffset,
        status: 'verified',
        label: '3. Authorization: Bearer <jwt>',
        inspector: mintedJwtInspector,
      });
      packets.push({
        id: 'ch2-pkt-step4-call',
        edgeId: 'triangle-call-0-0',
        kind: 'bearer_token',
        label: 'Bearer JWT',
        ttlLabel: '1h',
        ttlProgress: 0.82,
        status: 'verified',
        inspector: mintedJwtInspector,
      });
    }

    return {
      nodes,
      edges,
      packets,
      metrics: [
        {
          label: 'Direct Mesh (N × M)',
          value: `${directCount}`,
          tone: 'neutral',
        },
        {
          label: 'Trust Triangle (N + M)',
          value: `${collapsedCount} links`,
          subvalue: savedPct > 0 ? `-${savedPct}% credentials` : undefined,
          tone: 'good',
        },
      ],
      canvasBanner: {
        text: `COLLAPSED ${directCount} SECRETS → ${collapsedCount} TRUST LINKS (${savedPct}% REDUCTION)`,
        tone: 'good',
      },
      defaultInspector: packets[0]?.inspector ?? mintedJwtInspector,
    };
  },
};
