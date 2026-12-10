import type { ChapterDefinition } from '../../lib/sceneTypes';
import { ch1NaiveMesh } from './ch1-naive-mesh';
import { ch2TrustTriangle } from './ch2-trust-triangle';
import { ch3HumanOAuth } from './ch3-human-oauth';
import { ch4MachineRfc7523 } from './ch4-machine-rfc7523';
import { ch5GithubApps } from './ch5-github-apps';
import { ch6DpopSenderConstrained } from './ch6-dpop-sender-constrained';
import { ch7WagAgenticScale } from './ch7-wag-agentic-scale';
import { ch8CredentialBroker } from './ch8-credential-broker';

export const ALL_CHAPTERS: ChapterDefinition<Record<string, unknown>>[] = [
  ch1NaiveMesh as unknown as ChapterDefinition<Record<string, unknown>>,
  ch2TrustTriangle as unknown as ChapterDefinition<Record<string, unknown>>,
  ch3HumanOAuth as unknown as ChapterDefinition<Record<string, unknown>>,
  ch4MachineRfc7523 as unknown as ChapterDefinition<Record<string, unknown>>,
  ch5GithubApps as unknown as ChapterDefinition<Record<string, unknown>>,
  ch6DpopSenderConstrained as unknown as ChapterDefinition<Record<string, unknown>>,
  ch7WagAgenticScale as unknown as ChapterDefinition<Record<string, unknown>>,
  ch8CredentialBroker as unknown as ChapterDefinition<Record<string, unknown>>,
];
