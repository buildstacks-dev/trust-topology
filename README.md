# Trust Topology

An interactive, 100% client-side visual explainer of how human and machine authentication evolved—from $N \times M$ static API keys through the $N + M$ Trust Triangle, OAuth 2.0 & OIDC, RFC 7523 asymmetric proof, GitHub Apps 2D downscoping, DPoP (RFC 9449), Workload Authorization Grants (WAG & ID-JAG), and the Agentic Credential Broker.

## Interactive Chapters

1. **Direct Trust & The $N \times M$ Wall** — Scale $1 \dots 20$ clients and services ($400$ static keys) and simulate a static key vault leak.
2. **Collapsing $N \times M$ Into $N + M$ (The Trust Triangle)** — Introduce a Central Authorization Server and inspect RS256 JWT minting + stateless JWKS verification.
3. **Human Identity — OAuth 2.0 & OIDC Delegation** — Contrast PKCE authorization codes and `ID Token` vs. `Access Token` audiences against password-sharing anti-patterns.
4. **Machine-to-Machine & Asymmetric Proof (RFC 7523)** — Vaulted `.pem` assertions vs. the 3 failure modes of sending client-signed JWTs directly to microservices.
5. **GitHub Apps vs. OAuth Apps vs. Fine-Grained PATs** — 100-registration cap vs. unlimited installations, live 2D JSON downscoping builder, `ghs_` opaque bearer tokens over TLS, and bot PR separation of duties.
6. **The Bearer Token Flaw & DPoP (RFC 9449)** — Steal and replay a bearer token (`200 OK` breach), then bind `cnf.jkt` with ES256 DPoP proofs (`401` rejected).
7. **The Agentic Explosion — WAG & ID-JAG** — Scale to `1,000` ephemeral AI agents with `typ: oauth-wag+jwt`, compare against `oauth-id-jag+jwt`, enforce `(iss, sub)` policy (never `nickname`), and surgically revoke 1 rogue agent.
8. **The Full Stack — Agentic Credential Broker** — Compare Scoped Token Broker (`Mode A`) vs. Zero-Token MCP Gateway (`Mode B`) under a live Prompt Injection stress-test.

## Local Development & Static Build

```bash
npm install
npm run dev      # Starts Vite dev server at http://localhost:5173
npm run build    # Type-checks and outputs zero-backend static bundle to dist/
```

The generated `dist/` directory is 100% static HTML/CSS/JS and deploys directly to **Vercel**, **DigitalOcean App Platform (Static Site)**, or **Google Cloud Storage / Cloud Run** with zero environment variables or backend services.

## Navigation & Deep-Linking

* **Keyboard:** `←` / `→` to step backward/forward, `Space` to play/pause live packet flows.
* **Shareable URLs:** Every chapter and step syncs automatically to `?chapter=<1-8>&step=<1-4>`.
