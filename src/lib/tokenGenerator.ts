/**
 * Deterministic client-side JWT, API Key, and HTTP preview builder
 * for the Token X-Ray Inspector.
 */

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function deterministicHex(seed: string, length: number): string {
  let h = 2166136261;
  let out = '';
  for (let round = 0; out.length < length; round++) {
    const str = `${seed}:${round}`;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    out += (h >>> 0).toString(16).padStart(8, '0');
  }
  return out.slice(0, length);
}

export function buildSimulatedJwt(
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
  sigSeed = 'trust-topology-rs256'
): string {
  const encodedHeader = toBase64Url(JSON.stringify(header));
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const fakeSigBytes = deterministicHex(`${sigSeed}:${encodedHeader}.${encodedPayload}`, 64);
  const encodedSig = toBase64Url(fakeSigBytes).slice(0, 43);
  return `${encodedHeader}.${encodedPayload}.${encodedSig}`;
}

export function buildStaticApiKey(clientName: string, serviceName: string): string {
  const digest = deterministicHex(`${clientName}->${serviceName}`, 24);
  return `sk_live_${clientName.replace(/[^a-z0-9]/gi, '').slice(0, 6)}_${digest}`;
}

export function buildOpaqueGithubToken(seed: string): string {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  const hex = deterministicHex(`ghs:${seed}`, 72);
  let body = '';
  for (let i = 0; i < 36; i++) {
    const byte = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    body += chars[byte % chars.length];
  }
  return `ghs_${body}`;
}
