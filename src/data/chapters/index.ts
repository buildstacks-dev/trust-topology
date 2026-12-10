import type { ChapterDefinition } from '../../lib/sceneTypes';
import { ch1NaiveMesh } from './ch1-naive-mesh';
import { ch2TrustTriangle } from './ch2-trust-triangle';
import { ch3HumanOAuth } from './ch3-human-oauth';
import { ch4MachineRfc7523 } from './ch4-machine-rfc7523';
import { ch5GithubApps } from './ch5-github-apps';
import { ch6DpopSenderConstrained } from './ch6-dpop-sender-constrained';
import { ch7WagAgenticScale } from './ch7-wag-agentic-scale';
import { ch8CredentialBroker } from './ch8-credential-broker';

// Clear temporary v2Pilot badge now that all 8 chapters run the unified v2 standard
function finalizeV2<T extends Record<string, unknown>>(
  chapter: ChapterDefinition<T>
): ChapterDefinition<Record<string, unknown>> {
  return {
    ...(chapter as unknown as ChapterDefinition<Record<string, unknown>>),
    v2Pilot: false,
  };
}

export const ALL_CHAPTERS: ChapterDefinition<Record<string, unknown>>[] = [
  finalizeV2(ch1NaiveMesh),
  finalizeV2(ch2TrustTriangle),
  finalizeV2(ch3HumanOAuth),
  finalizeV2(ch4MachineRfc7523),
  finalizeV2(ch5GithubApps),
  finalizeV2(ch6DpopSenderConstrained),
  finalizeV2(ch7WagAgenticScale),
  finalizeV2(ch8CredentialBroker),
];
