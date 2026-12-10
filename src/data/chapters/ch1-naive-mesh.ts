import type {
  ActorNodeSpec,
  ChapterDefinition,
  EdgeSpec,
  InspectorTargetData,
  PacketSpec,
  ResolvedScene,
  StationaryExchangeRow,
} from '../../lib/sceneTypes';
import { getVerticalColumnLayout } from '../../lib/geometry';
import { buildStaticApiKey } from '../../lib/tokenGenerator';
import { getClientName, getServiceName, toHostSlug } from './sharedNames';

export type ExposureMode = 'none' | 'single-key' | 'keystore';

export interface Ch1State extends Record<string, unknown> {
  clients: number;
  services: number;
  exposureMode: ExposureMode;
}

function maskKey(key: string): string {
  return `${key.slice(0, 12)}••••••••${key.slice(-4)}`;
}

export const ch1NaiveMesh: ChapterDefinition<Ch1State> = {
  id: 'ch1-naive-mesh',
  number: 1,
  shortTitle: 'API keys',
  learnerQuestion: 'How does an API recognize its caller?',
  technicalSubtitle: 'Direct pairwise trust · Static API keys',
  timelineLabel: '1988 · Kerberos before the web | 2006 · HTTP Negotiate',
  timelineSourceUrl: 'https://www.rfc-editor.org/rfc/rfc4559',
  timelineSourceLabel: 'Kerberos over HTTP (RFC 4559)',
  pathGroup: 'foundations',
  v2Pilot: true,
  title: 'How does an API recognize its caller?',
  subtitle: 'Follow one request, count pairwise secrets, and test a key leak.',
  track: 'foundations',
  trackLabel: 'Foundations · Pattern still in use',
  implemented: true,
  initialState: {
    clients: 3,
    services: 3,
    exposureMode: 'none',
  },
  steps: [
    {
      id: 'ch1-beat-1',
      title: 'How does Orders recognize Checkout?',
      explanation:
        'A customer clicks Buy. Checkout asks the Orders API you maintain to create an order—but anyone who knows the address can send POST /orders.',
      teachingNote: 'Network sign-in was already sophisticated before the web. MIT described Kerberos tickets in 1988. Early HTTP had no authentication headers. HTTP/1.0 documented Basic in 1996, and HTTP Negotiate later brought Kerberos to web servers. The API key here illustrates a trust pattern in use today.',
      primaryActionLabel: 'Show the request',
      startStill: true,
      visibleControlIds: [],
      audioSrc: '/audio/ch1-b1.mp3',
      cues: [
        {
          id: 'ch1-b1-c1',
          text: 'A customer clicks Buy. A moment later, a request reaches the service you maintain.',
          startSec: 0.0,
          endSec: 4.78,
          highlightNodes: ['service-0'],
          durationMs: 4780,
        },
        {
          id: 'ch1-b1-c2',
          text: 'It asks you to create an order. That’s what Checkout usually asks for.',
          startSec: 4.78,
          endSec: 8.86,
          highlightNodes: ['client-0'],
          highlightEdges: ['edge-0-0'],
          durationMs: 4080,
        },
        {
          id: 'ch1-b1-c3',
          text: 'But anyone who knows the address can ask the same thing. What could Checkout send that your service would recognize?',
          startSec: 8.86,
          endSec: 15.62,
          highlightNodes: ['client-0', 'service-0'],
          highlightEdges: ['edge-0-0'],
          durationMs: 6760,
        },
      ],
    },
    {
      id: 'ch1-beat-2',
      title: 'Orders checks its key table',
      explanation:
        'Checkout sends the API key you gave it. Orders matches that key in its local table, checks its permission rule, and returns 201 Created.',
      teachingNote:
        'Finding the key tells Orders which caller the key was issued to. A separate rule decides whether that caller can create an order.',
      quickCheck: {
        question: 'If Checkout had read-only access, should POST /orders succeed?',
        yesIsCorrect: false,
        explanation:
          'Recognizing Checkout (authentication) is separate from permitting POST /orders (authorization). Orders should refuse with 403.',
      },
      architectNote:
        'Real-world API keys can carry narrower scopes and configured expiration dates. In this opening example, these keys have neither restriction so we can isolate the pairwise scaling trade-off.',
      inspectButtonLabel: 'Inspect exchange',
      inspectDefaultTab: 'verdict',
      visibleControlIds: [],
      audioSrc: '/audio/ch1-b2.mp3',
      cues: [
        {
          id: 'ch1-b2-c1',
          text: 'Checkout attaches an API key you issued to its team earlier.',
          startSec: 0.0,
          endSec: 4.25,
          highlightNodes: ['client-0'],
          highlightEdges: ['edge-0-0'],
          durationMs: 4250,
        },
        {
          id: 'ch1-b2-c2',
          text: 'Orders looks that key up in its own table and recognizes Checkout.',
          startSec: 4.25,
          endSec: 8.93,
          highlightNodes: ['service-0'],
          durationMs: 4680,
        },
        {
          id: 'ch1-b2-c3',
          text: 'A separate permission rule confirms Checkout is allowed to create an order, so Orders returns 201 Created. Simple for one pair of services.',
          startSec: 8.93,
          endSec: 18.79,
          highlightNodes: ['service-0'],
          highlightEdges: ['edge-0-0'],
          durationMs: 9860,
        },
      ],
    },
    {
      id: 'ch1-beat-3',
      title: 'What happens when Inventory joins?',
      explanation:
        'Three callers (Checkout, Billing, Deploy CLI) each call three services (Orders, Ledger, Users). With one distinct key per pair, that takes 9 keys.',
      postRevealExplanation:
        '9 → 12 pairwise keys. Inventory needed 3 new keys—one for each caller—while the original 9 kept working untouched.',
      prediction: {
        id: 'ch1-pred-fourth-service',
        prompt:
          'Inventory API joins as a fourth service, and all three callers need it. How many new keys will the team issue?',
        options: [
          {
            id: '1-key',
            label: '1 new key',
            isCorrect: false,
            feedback:
              'Under pairwise trust (one distinct key per caller/service pair), Inventory needs a separate key for each of the 3 callers.',
          },
          {
            id: '3-keys',
            label: '3 new keys',
            isCorrect: true,
            feedback:
              'Checkout, Billing, and Deploy CLI each need a new key for Inventory API, bringing the total from 9 to 12.',
          },
          {
            id: '4-keys',
            label: '4 new keys',
            isCorrect: false,
            feedback:
              'Only 3 callers exist right now, so adding Inventory requires 3 new keys—one per caller.',
          },
        ],
        skipLabel: 'Skip',
        revealStatePatch: { services: 4 },
      },
      tryItPrompt:
        'Add another caller or service to see which teams must issue new pairwise keys.',
      tryItButtonLabel: 'Try scaling',
      inspectButtonLabel: 'Inspect exchange',
      deferTryItUntilReveal: true,
      visibleControlIds: ['clients', 'services'],
      audioSrc: '/audio/ch1-b3.mp3',
      revealAudioSrc: '/audio/ch1-b3-reveal.mp3',
      cues: [
        {
          id: 'ch1-b3-c1',
          text: 'Now your system has three callers and three services. With one distinct secret per pair, the team maintains nine pairwise keys.',
          startSec: 0.0,
          endSec: 9.42,
          highlightNodes: ['client-0', 'client-1', 'client-2'],
          durationMs: 9420,
        },
        {
          id: 'ch1-b3-c2',
          text: 'Next, a fourth service, Inventory API, joins, and all three callers need to reach it.',
          startSec: 9.42,
          endSec: 15.72,
          highlightNodes: ['service-0', 'service-1', 'service-2'],
          durationMs: 6300,
        },
        {
          id: 'ch1-b3-c3',
          text: 'Before we wire it up, how many new keys will the team have to issue?',
          startSec: 15.72,
          endSec: 20.76,
          durationMs: 5040,
        },
      ],
      revealCues: [
        {
          id: 'ch1-b3-r1',
          text: 'Three new keys: one for Checkout, one for Billing, and one for Deploy CLI.',
          startSec: 0.0,
          endSec: 5.61,
          highlightNodes: ['service-3'],
          highlightEdges: ['edge-0-3', 'edge-1-3', 'edge-2-3'],
          durationMs: 5610,
        },
        {
          id: 'ch1-b3-r2',
          text: 'That takes the team from nine keys to twelve, while the original nine keep working untouched.',
          startSec: 5.61,
          endSec: 12.65,
          highlightNodes: ['service-3'],
          durationMs: 7040,
        },
      ],
    },
    {
      id: 'ch1-beat-4',
      title: 'What if Checkout’s keys leak?',
      explanation:
        'Follow Checkout’s row to compare leaking one key versus exposing Checkout’s entire key store when keys have no expiry.',
      tryItPrompt:
        'Switch between one exposed key and Checkout’s whole key store to see which services stay unaffected.',
      inspectButtonLabel: 'Inspect exposed request',
      visibleControlIds: ['exposureMode'],
      architectNote:
        'Rotating static pairwise secrets safely requires dual-key overlap or coordinated deploys across both caller and receiver.',
      audioSrc: '/audio/ch1-b4.mp3',
      cues: [
        {
          id: 'ch1-b4-c1',
          text: 'Now imagine Checkout’s environment is exposed in a log or container dump.',
          startSec: 0.0,
          endSec: 5.05,
          highlightNodes: ['client-0'],
          durationMs: 5050,
        },
        {
          id: 'ch1-b4-c2',
          text: 'Follow Checkout’s row across the diagram.',
          startSec: 5.05,
          endSec: 7.89,
          highlightEdges: ['edge-0-0', 'edge-0-1', 'edge-0-2', 'edge-0-3'],
          durationMs: 2840,
        },
        {
          id: 'ch1-b4-c3',
          text: 'Because these example keys have no expiry, every service whose key was exposed keeps accepting requests until that service disables the stolen key. Installing a replacement at Checkout restores legitimate access.',
          startSec: 7.89,
          endSec: 17.5,
          highlightNodes: ['service-0', 'service-1', 'service-2', 'service-3'],
          durationMs: 9610,
        },
      ],
    },
    {
      id: 'ch1-beat-5',
      title: 'What happens when Shipping joins?',
      explanation:
        'Inventory took 3 new keys, and Shipping will need another secret from every caller (N × M)—could a new service trust one central issuer instead?',
      visibleControlIds: ['clients', 'services'],
      tryItPrompt:
        'Test how pairwise secrets grow as N callers and M services scale.',
      audioSrc: '/audio/ch1-b5.mp3',
      cues: [
        {
          id: 'ch1-b5-c1',
          text: 'Inventory took three new keys. Next week, Shipping joins, and every caller needs another secret.',
          startSec: 0.0,
          endSec: 7.03,
          highlightNodes: ['client-0', 'service-0'],
          durationMs: 7030,
        },
        {
          id: 'ch1-b5-c2',
          text: 'In a fully connected mesh, adding services multiplies keys across every team. There has to be a cleaner way for a service to trust a caller without holding its secret.',
          startSec: 7.03,
          endSec: 19.27,
          highlightNodes: ['client-0', 'service-0'],
          durationMs: 12240,
        },
      ],
    },
  ],
  controls: [
    {
      id: 'clients',
      type: 'slider',
      label: 'Callers (N)',
      min: 1,
      max: 12,
      step: 1,
    },
    {
      id: 'services',
      type: 'slider',
      label: 'Services (M)',
      min: 1,
      max: 12,
      step: 1,
    },
    {
      id: 'exposureMode',
      type: 'segmented',
      label: 'Exposure scope on Checkout’s row',
      options: [
        { value: 'none', label: 'No leak' },
        { value: 'single-key', label: '1 key (Orders)' },
        { value: 'keystore', label: 'Key store (all)' },
      ],
    },
  ],
  onStepEnter: (stepIndex, prev) => {
    if (stepIndex === 0 || stepIndex === 1) {
      return { ...prev, clients: 1, services: 1, exposureMode: 'none' };
    }
    if (stepIndex === 2) {
      return { ...prev, clients: 3, services: 3, exposureMode: 'none' };
    }
    if (stepIndex === 3) {
      return { ...prev, clients: 3, services: 4, exposureMode: 'keystore' };
    }
    return { ...prev, clients: 3, services: 4, exposureMode: 'none' };
  },
  resolveScene: (state, stepIndex, meta): ResolvedScene => {
    const isSinglePairBeat = stepIndex <= 1;
    const N = isSinglePairBeat
      ? 1
      : Math.max(1, Math.min(12, Number(state.clients) || 3));
    const M = isSinglePairBeat
      ? 1
      : Math.max(1, Math.min(12, Number(state.services) || 3));
    const exposureMode: ExposureMode =
      stepIndex === 3
        ? state.exposureMode === 'none' ||
          state.exposureMode === 'single-key' ||
          state.exposureMode === 'keystore'
          ? state.exposureMode
          : 'keystore'
        : 'none';

    const totalSecrets = N * M;
    const isPredictionRevealed =
      stepIndex === 2 && Boolean(meta?.predictionResolved) && M >= 4;

    const clientLayout = getVerticalColumnLayout(N);
    const serviceLayout = getVerticalColumnLayout(M);

    const checkoutName = getClientName(0);
    const ordersName = getServiceName(0);
    const primaryKey = buildStaticApiKey('checkout', 'orders-api');
    const maskedPrimaryKey = maskKey(primaryKey);

    const nodes: ActorNodeSpec[] = [];
    const edges: EdgeSpec[] = [];
    const packets: PacketSpec[] = [];
    const exchanges: StationaryExchangeRow[] = [];

    const buildPairInspector = (
      cIdx: number,
      sIdx: number,
      compromised: boolean,
      awaitingKey: boolean
    ): InspectorTargetData => {
      const cName = getClientName(cIdx);
      const sName = getServiceName(sIdx);
      const host = `${toHostSlug(sName)}.internal`;
      const rawKey = buildStaticApiKey(toHostSlug(cName), toHostSlug(sName));
      const masked = maskKey(rawKey);
      const op = sIdx === 0 ? 'POST /orders' : 'GET /records';

      return {
        id: `ch1-pair-${cIdx}-${sIdx}-${compromised}-${awaitingKey}`,
        kind: 'packet',
        title: awaitingKey
          ? `Unauthenticated request (${cName} → ${sName})`
          : compromised
            ? `Exposed key accepted (${cName}’s key → ${sName})`
            : `Pairwise API key (${cName} → ${sName})`,
        subtitle: awaitingKey
          ? 'No credential attached yet'
          : compromised
            ? 'Stolen key has no expiry — receiver accepts it'
            : 'Verified against receiver’s local key table',
        senderLabel: compromised ? `Stolen ${cName} key` : cName,
        receiverLabel: sName,
        verdictLabel: awaitingKey
          ? 'Awaiting key'
          : compromised
            ? 'Compromised · Accepted'
            : sIdx === 0 ? 'Allowed · 201' : 'Allowed · 200',
        verdictTone: awaitingKey
          ? 'pending'
          : compromised
            ? 'compromised'
            : 'allowed',
        verdictSentence: awaitingKey
          ? `${sName} has no proof of who sent ${op} yet.`
          : compromised
            ? `${sName} accepted ${cName}’s exposed key because it matches its local table and has no expiry.`
            : `${sName} recognized ${cName}’s key in its local table and allowed ${op}.`,
        summary: awaitingKey
          ? `A customer clicked Buy, and ${cName} needs to call ${op} on ${sName}.`
          : compromised
            ? `Because these example keys have no expiration and no caller binding, ${sName} cannot tell an attacker apart from ${cName} until the receiver disables the old key.`
            : `${cName} sent its assigned static key over TLS. ${sName} matched the key hash to "${cName}" and checked its local permission rule.`,
        whyItMatters: awaitingKey
          ? 'Every chapter returns to one question: why would the receiver trust this request?'
          : 'Pairwise secrets work cleanly for one pair, but multiply as N × M across a fully connected mesh.',
        askQuestions: [
          {
            question: 'Who issued this?',
            answer: `${sName}’s team generated this static key and handed it out-of-band to ${cName}.`,
          },
          {
            question: 'Who checks it?',
            answer: `${sName} checks it locally against its own key table—no central authority is involved.`,
          },
          {
            question: 'What happens if it expires?',
            answer:
              'These example keys have no configured expiry, so a leaked key keeps working until the service disables it. Installing a replacement at Checkout restores access.',
          },
        ],
        http: awaitingKey
          ? undefined
          : {
              method: sIdx === 0 ? 'POST' : 'GET',
              url: `https://${host}/v1/${sIdx === 0 ? 'orders' : 'records'}`,
              headers: {
                Host: host,
                Authorization: `ApiKey ${rawKey}`,
                'Content-Type': 'application/json',
              },
              maskedHeaders: {
                Host: host,
                Authorization: `ApiKey ${masked}`,
                'Content-Type': 'application/json',
              },
              body:
                sIdx === 0
                  ? { item_id: 'sku_4821', quantity: 1 }
                  : undefined,
              responseStatus: sIdx === 0
                  ? '201 Created'
                  : '200 OK',
              responseBody: {
                matched_caller: cName,
                permission_checked:
                  sIdx === 0 ? 'orders:create' : 'records:read',
                decision: 'allowed',
              },
              transportNote:
                'Simulated application-layer HTTP inside TLS. One moving diagram envelope represents this logical request, not a single TCP packet.',
            },
        token: awaitingKey
          ? undefined
          : {
              rawToken: rawKey,
              maskedToken: masked,
              isExampleData: true,
              tokenTypeLabel: 'Static Pairwise API Key (Example Data)',
              opaquePreview: {
                format: 'Opaque random string (carries no readable claims)',
                prefix: 'sk_live_',
                expiry_in_example: 'none (until manual rotation)',
              },
              receiverRecordsLabel: `Stored by ${sName} (Not Inside the Key)`,
              receiverRecords: {
                key_hash_owner: cName,
                allowed_action: sIdx === 0 ? 'orders:create' : 'records:read',
                status: compromised ? 'active (still trusted!)' : 'active',
                total_callers_in_table: N,
              },
              claimAnnotations: [
                {
                  claim: 'expiry_in_example',
                  label: 'No Configured Expiry',
                  whyItMatters:
                    'Real keys can be configured with expiry dates; these example keys stay valid indefinitely until rotated.',
                  highlight: compromised ? 'danger' : 'warn',
                },
              ],
            },
      };
    };

    for (let i = 0; i < N; i++) {
      const cName = getClientName(i);
      const isCheckoutCompromised = exposureMode !== 'none' && i === 0;
      nodes.push({
        id: `client-${i}`,
        role: 'client',
        label: cName,
        subtitle:
          clientLayout.density === 'standard'
            ? stepIndex === 0
              ? 'Customer clicked Buy'
              : `Holds ${M} pairwise ${M === 1 ? 'key' : 'keys'}`
            : undefined,
        x: 175,
        y: clientLayout.ys[i],
        density: clientLayout.density,
        badge: isCheckoutCompromised
          ? exposureMode === 'single-key'
            ? '1 KEY LEAKED'
            : 'KEY STORE LEAKED'
          : stepIndex === 0
            ? 'CALLER'
            : `${M} ${M === 1 ? 'key' : 'keys'}`,
        status: isCheckoutCompromised
          ? 'compromised'
          : i === 0
            ? 'active'
            : 'normal',
        inspector: buildPairInspector(
          i,
          0,
          isCheckoutCompromised,
          stepIndex === 0
        ),
      });
    }

    for (let j = 0; j < M; j++) {
      const sName = getServiceName(j);
      const isNewFourthService = isPredictionRevealed && j === 3;
      const isExposedService =
        (exposureMode === 'single-key' && j === 0) ||
        exposureMode === 'keystore';

      nodes.push({
        id: `service-${j}`,
        role: 'resource',
        label: sName,
        subtitle:
          serviceLayout.density === 'standard'
            ? stepIndex === 0
              ? 'Service you maintain'
              : isExposedService
                ? 'Still accepts stolen key'
                : `Local table: ${N} ${N === 1 ? 'key' : 'keys'}`
            : undefined,
        x: 825,
        y: serviceLayout.ys[j],
        density: serviceLayout.density,
        badge: isExposedService
          ? 'COMPROMISED'
          : exposureMode !== 'none'
            ? 'UNAFFECTED'
            : isNewFourthService
              ? 'NEW (+3 KEYS)'
              : stepIndex === 0
                ? 'RECEIVER'
                : stepIndex === 1
                  ? 'ALLOWED · 201'
                  : `${N} ${N === 1 ? 'key' : 'keys'}`,
        status: isExposedService
          ? 'compromised'
          : exposureMode !== 'none'
            ? 'muted'
            : isNewFourthService || (stepIndex === 1 && j === 0)
              ? 'verified'
              : j === 0
                ? 'active'
                : 'normal',
        inspector: buildPairInspector(0, j, isExposedService, stepIndex === 0),
      });
    }

    for (let i = 0; i < N; i++) {
      for (let j = 0; j < M; j++) {
        const isCompromisedEdge =
          i === 0 &&
          ((exposureMode === 'single-key' && j === 0) ||
            exposureMode === 'keystore');
        const isNewInventoryEdge = isPredictionRevealed && j === 3;
        const isPrimaryEdge = i === 0 && j === 0;

        const status: EdgeSpec['status'] = isCompromisedEdge
          ? 'compromised'
          : isNewInventoryEdge
            ? 'active'
            : isPrimaryEdge && exposureMode === 'none'
              ? stepIndex === 1
                ? 'verified'
                : 'active'
              : 'mesh-bg';

        const inspector = buildPairInspector(
          i,
          j,
          isCompromisedEdge,
          stepIndex === 0
        );

        edges.push({
          id: `edge-${i}-${j}`,
          from: `client-${i}`,
          to: `service-${j}`,
          status,
          dashed: stepIndex === 0,
          label:
            isPrimaryEdge && stepIndex === 0
              ? 'POST /orders'
              : isPrimaryEdge && stepIndex === 1
                ? 'POST /orders · ApiKey'
                : undefined,
          inspector,
        });
      }
    }

    if (stepIndex === 0) {
      const insp = buildPairInspector(0, 0, false, true);
      exchanges.push({
        id: 'ex-ch1-b1',
        edgeId: 'edge-0-0',
        sender: checkoutName,
        receiver: ordersName,
        operation: 'POST /orders',
        verdictLabel: 'Awaiting key',
        verdictTone: 'pending',
        inspector: insp,
      });
    } else if (exposureMode === 'single-key') {
      const insp = buildPairInspector(0, 0, true, false);
      packets.push({
        id: 'pkt-leak-orders',
        edgeId: 'edge-0-0',
        kind: 'static_key',
        label: 'Leaked Orders key',
        ttlLabel: 'no exp',
        status: 'compromised',
        inspector: insp,
      });
      exchanges.push({
        id: 'ex-leak-orders',
        edgeId: 'edge-0-0',
        sender: 'Stolen Checkout key',
        receiver: ordersName,
        operation: 'POST /orders',
        verdictLabel: 'Compromised',
        verdictTone: 'compromised',
        inspector: insp,
      });
      if (M > 1) {
        const ledger = getServiceName(1);
        const refusal: InspectorTargetData = {
          id: 'ch1-orders-key-at-ledger', kind: 'packet',
          title: 'Ledger checks the copied Orders key', subtitle: 'Same presenter and key, different receiver',
          senderLabel: 'Holder of stolen Orders key', receiverLabel: ledger,
          verdictLabel: '401 · Unrecognized key', verdictTone: 'refused',
          verdictSentence: 'The identical key works at Orders. Ledger has no matching key in its own table.',
          summary: 'Without a matching key, Ledger cannot identify a caller or authorize the read.',
          whyItMatters: 'Losing this one key exposes one receiver.',
          http: {
            method: 'GET', url: `https://${toHostSlug(ledger)}.internal/v1/records`,
            headers: { Authorization: `ApiKey ${primaryKey}` },
            maskedHeaders: { Authorization: `ApiKey ${maskedPrimaryKey}` },
            responseStatus: '401 Unauthorized', responseBody: { error: 'unrecognized_key' },
          },
          token: { rawToken: primaryKey, maskedToken: maskedPrimaryKey, isExampleData: true,
            tokenTypeLabel: 'Copied Checkout → Orders API key' },
        };
        exchanges.push({
          id: 'ex-safe-ledger', edgeId: 'edge-0-1', sender: 'Stolen Orders key', receiver: ledger,
          operation: 'GET /records', verdictLabel: refusal.verdictLabel!, verdictTone: 'refused', inspector: refusal,
        });
        const ledgerEdge = edges.find(edge => edge.id === 'edge-0-1');
        if (ledgerEdge) ledgerEdge.inspector = refusal;
      }
    } else if (exposureMode === 'keystore') {
      const indices = Array.from({ length: Math.min(M, 3) }, (_, k) => k);
      indices.forEach((sIdx, k) => {
        const insp = buildPairInspector(0, sIdx, true, false);
        packets.push({
          id: `pkt-keystore-${sIdx}`,
          edgeId: `edge-0-${sIdx}`,
          kind: 'static_key',
          label: 'Exposed key',
          ttlLabel: 'no exp',
          status: 'compromised',
          delay: k * 0.25,
          inspector: insp,
        });
      });
      for (let sIdx = 0; sIdx < Math.min(M, 4); sIdx++) {
        const insp = buildPairInspector(0, sIdx, true, false);
        exchanges.push({
          id: `ex-ks-${sIdx}`,
          edgeId: `edge-0-${sIdx}`,
          sender: 'Exposed Checkout key',
          receiver: getServiceName(sIdx),
          operation: sIdx === 0 ? 'POST /orders' : 'GET /records',
          verdictLabel: 'Compromised',
          verdictTone: 'compromised',
          inspector: insp,
        });
      }
    } else if (isPredictionRevealed) {
      for (let i = 0; i < Math.min(N, 3); i++) {
        const insp = buildPairInspector(i, 3, false, false);
        if (i === 0 || i === 2) {
          packets.push({
            id: `pkt-new-inv-${i}`,
            edgeId: `edge-${i}-3`,
            kind: 'static_key',
            label: 'New key',
            delay: i === 0 ? 0 : 0.48,
            inspector: insp,
          });
        }
        exchanges.push({
          id: `ex-new-inv-${i}`,
          edgeId: `edge-${i}-3`,
          sender: getClientName(i),
          receiver: getServiceName(3),
          operation: 'Read with newly issued key',
          verdictLabel: 'Allowed · 200',
          verdictTone: 'allowed',
          inspector: insp,
        });
      }
    } else {
      const insp = buildPairInspector(0, 0, false, false);
      packets.push({
        id: 'pkt-ch1-primary',
        edgeId: 'edge-0-0',
        kind: 'static_key',
        label: maskedPrimaryKey.slice(0, 12),
        ttlLabel: 'no exp',
        status: stepIndex === 1 ? 'verified' : 'normal',
        inspector: insp,
      });
      exchanges.push({
        id: 'ex-ch1-primary',
        edgeId: 'edge-0-0',
        sender: checkoutName,
        receiver: ordersName,
        operation: 'POST /orders',
        verdictLabel: 'Allowed · 201',
        verdictTone: 'allowed',
        inspector: insp,
      });
    }

    let tryItOutcome: string | undefined;
    if (stepIndex === 2 || stepIndex === 4) {
      const svcNames = Array.from({ length: Math.min(M, 4) }, (_, j) =>
        getServiceName(j)
      ).join(', ');
      tryItOutcome = `${N} callers × ${M} services = ${totalSecrets} pairwise secrets. Adding 1 more caller touches all ${M} services (${svcNames}${M > 4 ? ', …' : ''}).`;
    } else if (stepIndex === 3) {
      tryItOutcome =
        exposureMode === 'none'
          ? 'No secrets leaked.'
          : exposureMode === 'single-key'
            ? `1 exposed key affects only Orders API (1 of ${M} services).`
            : `Checkout’s key store affects all ${M} services on its row.`;
    }

    const metrics = isSinglePairBeat
      ? [
          {
            label: 'Exchange',
            value: 'Checkout → Orders API',
            tone: 'accent' as const,
          },
          {
            label: 'Verdict',
            value: stepIndex === 0 ? 'Awaiting key' : 'Allowed · 201',
            tone: stepIndex === 0 ? ('warn' as const) : ('good' as const),
          },
        ]
      : [
          { label: 'Callers', value: String(N), tone: 'neutral' as const },
          { label: 'Services', value: String(M), tone: 'neutral' as const },
          {
            label: 'Pairwise Secrets',
            value: isPredictionRevealed
              ? `9 → ${totalSecrets}`
              : String(totalSecrets),
            subvalue: stepIndex >= 4 ? `(${N} × ${M})` : undefined,
            tone:
              exposureMode !== 'none'
                ? ('danger' as const)
                : isPredictionRevealed
                  ? ('accent' as const)
                  : ('neutral' as const),
          },
        ];

    const primaryEx = exchanges[0];

    return {
      nodes,
      edges,
      packets,
      exchanges,
      metrics,
      tryItOutcome,
      focusedMiniScene: {
        title: isSinglePairBeat
          ? 'Focused exchange'
          : `${N} × ${M} = ${totalSecrets} pairwise secrets`,
        actors: [
          {
            label: primaryEx?.sender ?? checkoutName,
            role: 'client',
            badge: isSinglePairBeat ? 'Caller' : `${M} keys`,
          },
          {
            label: primaryEx?.receiver ?? ordersName,
            role: 'resource',
            badge: isSinglePairBeat ? 'Receiver' : `${N} keys`,
          },
        ],
        arrowLabel: primaryEx?.operation ?? 'POST /orders',
        verdictLabel: primaryEx?.verdictLabel ?? 'Allowed',
        verdictTone: primaryEx?.verdictTone ?? 'allowed',
      },
      defaultInspector:
        exchanges[0]?.inspector ?? buildPairInspector(0, 0, false, false),
    };
  },
};
