import type {
  ActorNodeSpec,
  ChapterDefinition,
  EdgeSpec,
  InspectorTargetData,
  PacketSpec,
  ResolvedScene,
} from '../../lib/sceneTypes';
import { getVerticalColumnLayout } from '../../lib/geometry';
import { buildStaticApiKey } from '../../lib/tokenGenerator';
import { getClientName, getServiceName } from './sharedNames';

export interface Ch1State extends Record<string, unknown> {
  clients: number;
  services: number;
  leakActive: boolean;
}

export const ch1NaiveMesh: ChapterDefinition<Ch1State> = {
  id: 'ch1-naive-mesh',
  number: 1,
  shortTitle: 'N×M Direct Mesh',
  title: 'Direct Trust & The N × M Wall',
  subtitle: 'Why static passwords and pairwise API keys collapse at scale.',
  track: 'foundations',
  trackLabel: 'Foundations • Human & Machine',
  implemented: true,
  initialState: {
    clients: 3,
    services: 3,
    leakActive: false,
  },
  steps: [
    {
      id: 'ch1-step-1',
      title: '1. Pairwise Static Secrets',
      explanation:
        'Every client holds a dedicated static API key for every service it calls. At 3 × 3 = 9 secrets, direct verification feels harmless: each API checks its own local secret table.',
      architectNote:
        'Notice that authentication and authorization are fused: possessing the raw key is both proof of identity and blanket permission.',
    },
    {
      id: 'ch1-step-2',
      title: '2. The Quadratic N × M Spiderweb',
      explanation:
        'Drag the Clients (N) and Services (M) sliders upward. Credential count explodes quadratically (N × M): adding one new service forces secret injection into every caller.',
      architectNote:
        'At 20 clients × 20 microservices, teams juggle 400 long-lived secrets across CI variables, Kubernetes secrets, and service verifier databases.',
    },
    {
      id: 'ch1-step-3',
      title: '3. Static Key Leak & Unbounded Blast Radius',
      explanation:
        'Static keys never expire (TTL: ∞). When a client environment or shared build log leaks keys, every unlocked service stays exposed until operators manually rotate secrets on both ends.',
      architectNote:
        'Because static keys lack cryptographic binding or short TTLs, incident response requires coordinated secret rotation with potential production downtime.',
    },
  ],
  controls: [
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
    {
      id: 'leakActive',
      type: 'toggle',
      label: 'Leak 1 Key Vault',
      activeLabel: 'Key Leak Active (Click to Reset)',
      variant: 'danger',
    },
  ],
  onStepEnter: (stepIndex, prev) => {
    if (stepIndex === 0) {
      return { ...prev, clients: 3, services: 3, leakActive: false };
    }
    if (stepIndex === 1) {
      return {
        ...prev,
        clients: Math.max(prev.clients, 8),
        services: Math.max(prev.services, 8),
        leakActive: false,
      };
    }
    if (stepIndex === 2) {
      return {
        ...prev,
        clients: Math.max(prev.clients, 6),
        services: Math.max(prev.services, 6),
        leakActive: true,
      };
    }
    return prev;
  },
  resolveScene: (state): ResolvedScene => {
    const N = Math.max(1, Math.min(20, Number(state.clients) || 3));
    const M = Math.max(1, Math.min(20, Number(state.services) || 3));
    const leakActive = Boolean(state.leakActive);
    const totalCredentials = N * M;

    const clientLayout = getVerticalColumnLayout(N);
    const serviceLayout = getVerticalColumnLayout(M);

    const nodes: ActorNodeSpec[] = [];
    const edges: EdgeSpec[] = [];
    const packets: PacketSpec[] = [];

    for (let i = 0; i < N; i++) {
      const cName = getClientName(i);
      const isLeakedOrigin = leakActive && i === 0;
      nodes.push({
        id: `client-${i}`,
        role: 'client',
        label: cName,
        subtitle:
          clientLayout.density === 'standard'
            ? `env: ${M} static API keys`
            : undefined,
        x: 165,
        y: clientLayout.ys[i],
        density: clientLayout.density,
        badge: isLeakedOrigin ? 'LEAKED' : `${M} ${M === 1 ? 'key' : 'keys'}`,
        status: isLeakedOrigin ? 'compromised' : i === 0 ? 'active' : 'normal',
        inspector: {
          id: `inspect-client-${i}`,
          kind: 'node',
          title: `Client Workload: ${cName}`,
          subtitle: `Holds ${M} pairwise static secrets in environment memory`,
          summary: `${cName} must store ${M} distinct static API keys—one for every downstream service it talks to. Any container dump or debug log risks exposing all ${M} keys simultaneously.`,
          whyItMatters:
            'Every time a new service (M + 1) launches in your architecture, this client must be reconfigured and redeployed with another secret.',
          token: {
            tokenTypeLabel: `Client Secret Store (${M} Static Keys)`,
            opaquePreview: {
              workload: cName,
              injected_env_keys: M,
              sample_key: buildStaticApiKey(cName, getServiceName(0)),
              expires_at: null,
              rotation_mechanism: 'Manual secret rollout + restart',
            },
            claimAnnotations: [
              {
                claim: 'injected_env_keys',
                label: 'O(M) Secrets Per Caller',
                whyItMatters:
                  'Each client carries M static credentials, creating N × M total secret placements across the fleet.',
                highlight: 'warn',
              },
              {
                claim: 'expires_at',
                label: 'Zero Expiration',
                whyItMatters:
                  'Static API keys remain valid forever unless an operator revokes and replaces them.',
                highlight: 'danger',
              },
            ],
          },
        },
      });
    }

    for (let j = 0; j < M; j++) {
      const sName = getServiceName(j);
      const isUnlockedByLeak = leakActive;
      nodes.push({
        id: `service-${j}`,
        role: 'resource',
        label: sName,
        subtitle:
          serviceLayout.density === 'standard'
            ? `verifier DB: ${N} client hashes`
            : undefined,
        x: 835,
        y: serviceLayout.ys[j],
        density: serviceLayout.density,
        badge: isUnlockedByLeak ? 'UNLOCKED' : `${N} ${N === 1 ? 'key' : 'keys'}`,
        status: isUnlockedByLeak ? 'compromised' : j === 0 ? 'active' : 'normal',
        inspector: {
          id: `inspect-service-${j}`,
          kind: 'node',
          title: `Resource Service: ${sName}`,
          subtitle: `Maintains local lookup table for ${N} callers`,
          summary: `${sName} cannot trust a central authority—it must store and synchronize ${N} per-client API key hashes locally to authenticate incoming requests.`,
          whyItMatters:
            'Decentralized key tables drift out of sync, duplicate policy logic across M services, and delay emergency revocations.',
          token: {
            tokenTypeLabel: `Local Verifier Table (${N} Entries)`,
            opaquePreview: {
              service: sName,
              registered_callers: N,
              policy_model: 'Local ACL per static key',
              compromised_access: isUnlockedByLeak,
            },
            claimAnnotations: [
              {
                claim: 'registered_callers',
                label: 'Siloed Identity Registry',
                whyItMatters:
                  'Onboarding 1 new client requires writing a new key record into all M services.',
                highlight: 'warn',
              },
            ],
          },
        },
      });
    }

    const primaryClientName = getClientName(0);
    const primaryServiceName = getServiceName(0);
    const primaryApiKey = buildStaticApiKey(primaryClientName, primaryServiceName);

    const buildStaticPacketInspector = (
      cIdx: number,
      sIdx: number,
      leaked: boolean
    ): InspectorTargetData => {
      const cName = getClientName(cIdx);
      const sName = getServiceName(sIdx);
      const keyVal = buildStaticApiKey(cName, sName);
      return {
        id: `inspect-pkt-${cIdx}-${sIdx}`,
        kind: 'packet',
        title: leaked
          ? `Leaked Static Key → ${sName} (200 OK Breach)`
          : `Static API Key (${cName} → ${sName})`,
        subtitle: leaked
          ? 'Unexpiring bearer secret replayed from leaked environment'
          : 'Long-lived shared secret sent on every HTTP call',
        summary: leaked
          ? `An attacker extracted ${cName}'s static credential (${keyVal.slice(0, 18)}…) from a CI log. Because static keys have no TTL or sender binding, ${sName} accepts it immediately.`
          : `${cName} authenticates directly to ${sName} by sending a static shared API key in the Authorization header.`,
        whyItMatters:
          'Direct pairwise secrets couple authentication to every endpoint, scale as N × M, and turn a single leak into persistent unauthorized access.',
        http: {
          method: 'GET',
          url: `https://${sName}.internal/v1/records`,
          headers: {
            Host: `${sName}.internal`,
            Authorization: `ApiKey ${keyVal}`,
            'X-Caller-Env': leaked ? 'unknown-external-ip' : cName,
          },
          responseStatus: leaked ? '200 OK (Unauthorized Access!)' : '200 OK',
          responseBody: {
            authenticated_via: 'local_static_key_table',
            caller_assumed: cName,
            key_ttl: 'infinite',
            warning: leaked
              ? 'Service cannot distinguish attacker from legitimate workload'
              : 'Static secret transmitted over wire',
          },
        },
        token: {
          rawToken: keyVal,
          tokenTypeLabel: 'Opaque Static API Key (Shared Secret)',
          opaquePreview: {
            prefix: 'sk_live_',
            owner: cName,
            target_service: sName,
            ttl: '∞ (Never Expires)',
            total_mesh_secrets: totalCredentials,
            status: leaked ? 'COMPROMISED — ROTATION REQUIRED' : 'ACTIVE',
          },
          claimAnnotations: [
            {
              claim: 'ttl',
              label: 'Infinite Lifetime',
              whyItMatters:
                'Unlike a 45-second or 1-hour token, a leaked static key works months later until manually rotated.',
              highlight: 'danger',
            },
            {
              claim: 'total_mesh_secrets',
              label: `${N} × ${M} = ${totalCredentials} Secrets`,
              whyItMatters:
                'Quadratic credential growth makes automated auditing and rotation intractable at microservice scale.',
              highlight: 'warn',
            },
          ],
        },
      };
    };

    // Build all N x M pairwise edges
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < M; j++) {
        const edgeId = `edge-${i}-${j}`;
        const isLeakedEdge = leakActive && i === 0;
        const isPrimaryDemoEdge =
          !leakActive &&
          ((i === 0 && j === 0) ||
            (N > 1 && M > 1 && i === N - 1 && j === M - 1));

        const status: EdgeSpec['status'] = isLeakedEdge
          ? 'compromised'
          : isPrimaryDemoEdge
            ? 'active'
            : 'mesh-bg';

        const inspector =
          isLeakedEdge || isPrimaryDemoEdge || totalCredentials <= 25
            ? buildStaticPacketInspector(i, j, isLeakedEdge)
            : undefined;

        edges.push({
          id: edgeId,
          from: `client-${i}`,
          to: `service-${j}`,
          status,
          inspector,
        });
      }
    }

    // Add crisp animated packets on representative routes (cap to 4 packets for 60fps clarity)
    if (leakActive) {
      const stepStride = Math.max(1, Math.floor(M / 3));
      const targetIndices = Array.from(
        new Set([0, Math.min(M - 1, stepStride), M - 1])
      ).slice(0, 3);

      targetIndices.forEach((sIdx, idx) => {
        packets.push({
          id: `pkt-leak-0-${sIdx}`,
          edgeId: `edge-0-${sIdx}`,
          kind: 'static_key',
          label: 'LEAKED KEY',
          ttlLabel: '∞',
          status: 'compromised',
          delay: idx * 0.24,
          inspector: buildStaticPacketInspector(0, sIdx, true),
        });
      });
    } else {
      packets.push({
        id: 'pkt-static-primary',
        edgeId: 'edge-0-0',
        kind: 'static_key',
        label: primaryApiKey.slice(0, 12),
        ttlLabel: '∞',
        status: 'normal',
        delay: 0,
        inspector: buildStaticPacketInspector(0, 0, false),
      });

      if (N >= 2 && M >= 2) {
        const c2 = N - 1;
        const s2 = M - 1;
        packets.push({
          id: `pkt-static-secondary-${c2}-${s2}`,
          edgeId: `edge-${c2}-${s2}`,
          kind: 'static_key',
          label: buildStaticApiKey(getClientName(c2), getServiceName(s2)).slice(
            0,
            12
          ),
          ttlLabel: '∞',
          status: 'normal',
          delay: 0.45,
          inspector: buildStaticPacketInspector(c2, s2, false),
        });
      }
    }

    const defaultInspector = packets[0].inspector;

    return {
      nodes,
      edges,
      packets,
      metrics: [
        {
          label: 'Clients (N)',
          value: String(N),
          tone: 'neutral',
        },
        {
          label: 'Services (M)',
          value: String(M),
          tone: 'neutral',
        },
        {
          label: 'Total Static Secrets (N × M)',
          value: String(totalCredentials),
          subvalue:
            totalCredentials >= 100
              ? 'Spiderweb overload'
              : totalCredentials >= 25
                ? 'Quadratic growth'
                : 'Pairwise mesh',
          tone:
            leakActive || totalCredentials >= 64
              ? 'danger'
              : totalCredentials >= 20
                ? 'warn'
                : 'accent',
        },
      ],
      canvasBanner: leakActive
        ? {
            text: `KEY VAULT EXPOSED — ${M} ${M === 1 ? 'SERVICE' : 'SERVICES'} UNLOCKED (TTL: ∞)`,
            tone: 'danger',
          }
        : totalCredentials >= 100
          ? {
              text: `${totalCredentials} PAIRWISE SECRETS TO ROTATE & SYNC`,
              tone: 'warn',
            }
          : undefined,
      defaultInspector,
    };
  },
};
