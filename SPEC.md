# `SPEC.md` — Trust Topology: An Interactive Visual Story of Modern Authentication

## 1. Product Vision & Core Thesis

Build a self-contained, interactive web application that visually tells the complete story of **how human and machine authentication evolved**—from passwords and static API keys to OAuth 2.0, RFC 7523, GitHub Apps, DPoP, and the Workload Authorization Grant (WAG) for autonomous AI agents.

### The Organizing Narrative

Every chapter revolves around one recurring architectural insight:

1. **The Scaling Problem:** Direct trust creates an $N \times M$ mesh of credentials, keys, and policies.
2. **The Architectural Breakthrough:** Introducing a central authority collapses $N \times M$ into $N + M$.
3. **The Residual Trade-Off:** Each solution creates a new edge case (bearer token theft, static client registration limits, blast radius in agent sandboxes) that motivates the next chapter.

### Pedagogical Design Rules

* **Show First, Explain Second:** Every screen is anchored by a live, animated architectural canvas with flowing arrows and moving packet envelopes. Text is strictly concise (micro-copy, 2–3 sentences per step, never walls of prose).
* **Two Depths in One UI:**
* **Beginner Layer (Default):** Clean visual story with Play / Pause / Step Forward / Step Back controls and plain-English annotations.
* **Deep-Dive Layer (On-Demand):** Clicking any node, moving token, or arrow opens an **X-Ray Inspector** showing real HTTP endpoints, decoded JWT headers/payloads, opaque token prefixes (`ghs_...`), RFC numbers, and "Why this matters" architectural trade-offs.


* **Interactive Proof, Not Passive Slides:** Every chapter includes at least one **interactive toggle or stress-test** (e.g., scaling $N$ and $M$, stealing a bearer token mid-flight, revoking a single agent, or simulating a prompt injection) so the reader *experiences* why the architecture works.

---

## 2. Visual System & Interaction Architecture

### Layout (Desktop-First, Responsive)

* **Top Navigation Bar (Slim):**
* Chapter progress stepper (Chapters 1–8) with clickable chapter pills.
* **Track Badge** indicating the active chapter's focus: `Human Identity`, `Machine Identity`, `Security Hardening`, or `Agentic Scale`.
* Quick toggle: `Guided Story` vs. `Free Sandbox` (where controls are unlocked).


* **Main Workspace (Split View):**
* **Left / Center (65% width) — The Topology Canvas:** Interactive SVG/Canvas stage showing actors (Users, Agents, Apps, Auth Servers, Workload IdPs, Brokers, Resource Servers, Attacker). Animated glowing packets travel smoothly along curved Bezier paths between nodes.
* **Right Panel (35% width) — Narrative & X-Ray Inspector:**
* **Top half:** Current step title, 2–3 sentence explanation, step playback controls (`Prev`, `Play/Pause`, `Next`, `Speed: 0.5x / 1x / 2x`), and chapter-specific **Experiment Controls** (sliders and attack/policy toggles).
* **Bottom half:** **Live Packet & Token X-Ray** — updates automatically when a packet is in transit or clicked. Shows tabs for `Summary`, `HTTP Request`, and `Token Payload` (syntax-highlighted JSON with hoverable claims like `iss`, `sub`, `aud`, `exp`, `jti`, `cnf.jkt`).





### Semantic Color & Visual Language

Maintain strict visual consistency across all 8 chapters so users recognize patterns immediately:

* **Dark Slate Engineering Aesthetic** (high-contrast nodes, crisp vector lines, subtle dot-grid background—inspired by Linear, Stripe architecture diagrams, and Bartosz Ciechanowski's explainers; include a clean Light Mode toggle).
* **Node Roles:**
* Human / Browser: Soft Blue
* Client App / Autonomous Agent: Cyan / Teal
* Central Authority (Authorization Server / IdP / KDC): Amber / Gold (visually signals "Root of Trust")
* Resource Server / API / GitHub Repo: Emerald Green
* Credential Broker / MCP Gateway: Violet / Purple
* Threat / Compromised Sandbox / Attacker: Crimson Red


* **Credential Visual Icons (Moving Envelopes):**
* **Static Secret / API Key:** Solid grey key icon (never expires—visually heavy)
* **Private Key (`.pem`):** Locked padlock icon pinned inside a vault (never leaves its node; glows when signing)
* **Signed JWT Assertion:** Wax-sealed / signed envelope with a short countdown ring (e.g., `45s` or `10m`)
* **Bearer Access Token:** Glowing pass-card with `1h` countdown ring
* **Sender-Constrained Token (DPoP):** Pass-card chained by a visible cryptographic link to a proof badge



---

## 3. Chapter-by-Chapter Storyboard & Interactive Mechanics

### Chapter 1: Direct Trust & The $N \times M$ Wall

* **Track:** Foundations (Human & Machine)
* **Core Concept:** Why static passwords and per-service API keys collapse at scale.
* **Visual Scene:** $N$ clients on the left connected directly to $M$ services on the right, each line carrying a static key.
* **Interactive Controls:**
* Sliders for **Clients ($N$: 1 to 20)** and **Services ($M$: 1 to 20)**. Live counter displays total credentials to manage ($N \times M$) as the canvas turns into a chaotic spiderweb.
* **"Leak 1 Key" Button:** Highlights an exposed key and flashes every service/repo it unlocks, showing unbounded blast radius and manual rotation pain.



### Chapter 2: Collapsing $N \times M$ Into $N + M$ (The Trust Triangle)

* **Track:** Foundations
* **Core Concept:** The 40-year-old Kerberos/OAuth breakthrough: separating **Authentication** (proving who you are) from **Authorization** (what you can touch) using one Central Authority.
* **Visual Scene:** User clicks **"Introduce Authorization Server"**. The tangled $N \times M$ web smoothly animates and snaps into a clean hub-and-spoke topology ($N$ clients trust the AS; $M$ services trust only the AS's public key/token store).
* **Animated Flow:**
1. Client proves identity to the Authorization Server.
2. AS checks central policy and mints a short-lived token.
3. Client presents token to Resource Server; Resource Server verifies only the AS's signature—no client registry required.


* **Interactive Controls:**
* Same $N$ and $M$ sliders from Chapter 1, now comparing `Direct Trust (N × M)` vs. `Central Authority (N + M)` side by side in real time.



### Chapter 3: Human Identity — OAuth 2.0 & OIDC Delegation

* **Track:** Human Identity
* **Core Concept:** Letting an app act *on behalf of a human* without ever handing over the human's password.
* **Visual Scene:** Four nodes: Human (Browser), Client App, Authorization Server (IdP), Resource API.
* **Animated Flow:**
1. Redirect to IdP → Human logs in and approves granular consent screen.
2. Authorization Code flows back via browser redirect.
3. Client App exchanges Authorization Code (back-channel, with PKCE verifier) at `/oauth/token`.
4. AS returns **ID Token** (who the user is — OIDC) and **Access Token** (what the app can call — OAuth).


* **Interactive Controls:**
* Toggle **"Show Password Anti-Pattern vs. OAuth"** to visually contrast credential sharing with delegated consent.
* Clickable comparison card highlighting **ID Token vs. Access Token** in the X-Ray Inspector.



### Chapter 4: Machine-to-Machine & Asymmetric Proof (RFC 7523)

* **Track:** Machine Identity
* **Core Concept:** When no human is clicking "Approve," machines prove identity using asymmetric keys (`private_key_jwt` / `jwt-bearer`) rather than shared client secrets.
* **Visual Scene:** Client Machine (with locked Private Key vault), Authorization Server (holding Public Keys + Policy DB), and 3 Resource Microservices.
* **Animated Flow:**
1. Client signs a short-lived JWT locally (private key never leaves the box).
2. Client POSTs `client_assertion` to `/oauth/token`.
3. AS verifies signature, checks revocation/policy, and mints a 1-hour Access Token.
4. Client calls Resource Microservices with the Access Token.


* **Interactive Controls:**
* **"Why Not Send the Client JWT Directly to Every API?" Toggle:** Switches the canvas to a "Direct JWT" mode that visually reveals three failure modes: (a) every microservice now has to sync 50,000 client public keys, (b) the client cannot self-assert its own permissions, and (c) stateless JWTs cannot be revoked mid-flight.
* Callout note explaining why TLS already handles symmetric encryption so the app layer skips custom symmetric key handshakes.



### Chapter 5: Real-World Deep Dive — GitHub Apps vs. OAuth Apps vs. Fine-Grained PATs

* **Track:** Machine Identity
* **Core Concept:** How GitHub implemented the exact same cryptographic pattern with a RESTful wire format—and why Registration vs. Installation matters.
* **Visual Scene:** GitHub App Registry (capped at 100 registered apps) → Multiple Installations across Orgs/Repos → Token Minting flow.
* **Animated Flow:**
1. App signs 10-minute JWT (`iss = client_id`) with its RSA `.pem` key.
2. Sends `Authorization: Bearer <jwt>` to `POST /app/installations/{id}/access_tokens` with a JSON body specifying 2D downscoping (`repositories: ["repo-a"]`, `permissions: { contents: "write", pull_requests: "write" }`).
3. GitHub returns a 1-hour opaque bearer token (`ghs_...`).
4. Bot pushes commits / opens PR as `builder-agent[bot]`; separate `review-agent[bot]` approves PR (visually demonstrating branch protection and separation of duties).


* **Interactive Controls:**
* **3-Way Architecture Switcher:** `GitHub App` vs. `OAuth App` vs. `Fine-Grained PAT` (updates both diagram and comparison table).
* **Downscoping Builder:** User checks/unchecks repos and permissions (including `Repository creation: write`) and watches the live JSON request body and resulting `ghs_` token scope update in the X-Ray Inspector.
* **"Why Proprietary REST Instead of RFC 7523?" Callout:** Explains 2016 timing (pre-RFC 9396 Rich Authorization Requests), 2D JSON scoping vs. flat OAuth `scope` strings, and app-level management endpoints.



### Chapter 6: The Bearer Token Flaw & Sender-Constrained Tokens (DPoP)

* **Track:** Security Hardening
* **Core Concept:** A plain bearer token is cash—anyone who steals it can spend it for the next hour. Proof-of-possession binds the token back to the caller's cryptographic key.
* **Visual Scene:** Legitimate Client, Authorization Server, Resource Server, plus an **Attacker Node** tapping a leaked log / proxy.
* **Interactive Controls:**
* **"Steal Bearer Token" Button (Default Mode):** Copies the 1-hour token to the Attacker node. Attacker replays it to the Resource Server → **200 OK (Breach!)** flashes red.
* **"Enable DPoP (RFC 9449)" Switch:**
1. Client generates an ephemeral key pair and binds its public key thumbprint (`cnf.jkt`) into the minted token.
2. Every API call carries a fresh per-request `DPoP` proof JWT signed by that key (`htm`, `htu`, `ath`).
3. User clicks **"Steal Bearer Token"** again → Attacker replays the stolen token without the private key → Resource Server rejects it with **401 Unauthorized (Key Mismatch)** in crisp green shield animation.





### Chapter 7: The Agentic Explosion — Workload Authorization Grant (WAG) & ID-JAG

* **Track:** Agentic Scale
* **Core Concept:** Classic RFC 7523 breaks when platforms dynamically spin up thousands of ephemeral AI agents. WAG applies the $N \times M \to N + M$ collapse a **second time** by federating trust to the Workload Identity Provider.
* **Visual Scene:** Agent Platform (Workload IdP) spinning up ephemeral agents (`agent/7f3d9as3`, etc.) → Authorization Server → MCP Servers (e.g., Datadog, PostHog, Internal Tools).
* **Interactive Controls:**
* **"Spawn Ephemeral Agents" Slider (1 → 1,000):**
* In **Classic Registration Mode**, the Authorization Server's registration table overflows and turns red (forcing teams into the "shared god-key" anti-pattern).
* Toggle **"Enable WAG (`draft-carleton-workload-authz-grant`)"**: Admin registers the Workload IdP *once* (`iss` + JWKS + `tenant`). Agents authenticate on first contact with zero per-agent provisioning.


* **Animated WAG Flow:**
1. Platform mints a 45-second `typ: oauth-wag+jwt` grant naming `sub: agent/7f3d9as3`, `aud`, `exp`, `jti`.
2. Agent exchanges WAG at AS `/token` via RFC 7523 `jwt-bearer` + RFC 8707 `resource`.
3. AS evaluates policy strictly on `(iss, sub)` (visual tooltip warning: *never authorize on `nickname*`) and issues a short-lived token with **no refresh token**.


* **Principal Toggle: `Autonomous Agent (WAG)` vs. `Human-Delegated Agent (ID-JAG)`:** Switches the diagram to show an Enterprise SSO IdP minting an `oauth-id-jag+jwt` via RFC 8693 Token Exchange when an agent acts on behalf of a logged-in human.
* **"Revoke 1 Misbehaving Agent" Button:** Blocks a single `sub` at the AS without interrupting the other 999 agents or rotating any keys.



### Chapter 8: The Full Stack — Agentic Credential Broker Architecture (End-to-End Sandbox)

* **Track:** Agentic Scale (Capstone)
* **Core Concept:** Combining everything into a real-world production architecture: bridging standard WAG at the front door to proprietary GitHub Apps at the back door.
* **Visual Scene:** Five-stage pipeline:
1. **Agent Platform / Workload IdP** (signs 45s WAG)
2. **Ephemeral Builder Agent Sandbox** (untrusted execution zone)
3. **Credential Broker / GitHub MCP Gateway** (trusted boundary holding the `.pem` vault + `(iss, sub)` policy engine)
4. **GitHub Auth API** (`POST /app/installations/{id}/access_tokens`)
5. **Target Repositories** (`repo-a` allowed, `repo-b` blocked)


* **Interactive Controls:**
* **Execution Mode Switch:**
* *Mode A — Scoped Token Broker:* Broker returns a single-repo, 1-hour `ghs_` token to the sandbox for `git push`.
* *Mode B — Zero-Token MCP Gateway:* Broker executes the GitHub API call itself; no `ghs_` token ever enters the agent sandbox.


* **"Trigger Prompt Injection in Agent Sandbox" Button:** Visually compromises the agent container and shows:
* The `.pem` private key is completely unreachable (isolated inside the Broker).
* Attempts to touch `repo-b` or delete repos are blocked by downscoped policy.
* In Mode B, zero GitHub credentials are exfiltratable from the container environment.





---

## 4. Technical Architecture & Deployment Requirements

### Stack

* **Framework:** React 19 + TypeScript + Vite (static SPA build) or Next.js with `output: 'export'`. A **zero-backend static bundle** guarantees instant one-click deployment to **Vercel**, **DigitalOcean App Platform (Static Site)**, or **Google Cloud Storage / Cloud Run** with zero server maintenance or API keys.
* **Styling:** Tailwind CSS v4 with a clean custom design token system (CSS variables for semantic actor/token colors and light/dark themes).
* **Diagram & Animation Engine:**
* Build a **deterministic, data-driven SVG Topology Engine** paired with **Framer Motion** (or Motion) for smooth path-following packet animations (`offset-path` / `motionPath`), pulsing nodes, countdown rings, and layout transitions.
* *Avoid* dumping static Mermaid charts or rigid default React Flow boxes—custom clean SVG nodes and curved animated paths make the visual storytelling feel bespoke and fluid.


* **State Architecture:**
* Define each chapter as a typed **Scene Graph & Timeline State Machine** (`src/data/chapters/*.ts`):
* `nodes`: ID, role, label, coordinates (normalized 0–1000 viewport so it scales crisply on any screen), vault state, badge.
* `edges`: Source, target, curved path geometry, protocol label.
* `steps`: Ordered list of steps, each specifying active edges, animated packets (type, payload, lifetime, status), node highlights, and narrative copy.
* `experiments`: Chapter-specific reactive toggles/sliders that dynamically mutate nodes, edges, or packet outcomes (e.g., DPoP enabled, Prompt Injection active, $N$/$M$ count).




* **Deterministic Crypto/Token Simulation:**
* Write a lightweight TypeScript module (`src/lib/tokens.ts`) that renders realistic, dynamically updated JWTs (Base64URL-encoded header + payload + simulated signature), opaque `ghs_` tokens, and HTTP request/response previews reflecting the user's live toggle choices.


* **URL Deep-Linking:** Sync the active chapter and step to the URL hash or query string (`?chapter=7&step=3`) so community readers can share direct links to any concept.

### Repository Structure

```text
src/
├── components/
│   ├── canvas/
│   │   ├── TopologyCanvas.tsx       # Responsive SVG stage, grid, zoom/fit
│   │   ├── ActorNode.tsx            # Styled nodes with vaults, shields, states
│   │   ├── AnimatedEdge.tsx         # Curved Bezier arrows + glowing path state
│   │   └── PacketEnvelope.tsx       # Moving JWT / Bearer / DPoP packets (clickable)
│   ├── inspector/
│   │   ├── NarrativePanel.tsx       # Step text, playback bar, experiment controls
│   │   ├── TokenXRay.tsx            # Decoded JWT / HTTP / Claim tooltips
│   │   └── ComparisonMatrix.tsx     # Compact interactive tables (e.g., Ch. 5 & Ch. 7)
│   └── layout/
│       ├── ChapterNav.tsx           # Top progress stepper + track pills
│       └── ThemeToggle.tsx
├── data/
│   └── chapters/
│       ├── ch1-naive-mesh.ts
│       ├── ch2-trust-triangle.ts
│       ├── ch3-human-oauth.ts
│       ├── ch4-machine-rfc7523.ts
│       ├── ch5-github-apps.ts
│       ├── ch6-dpop-sender-constrained.ts
│       ├── ch7-wag-agentic-scale.ts
│       └── ch8-credential-broker.ts
├── lib/
│   ├── sceneTypes.ts                # Core TypeScript types for nodes/edges/steps
│   └── tokenGenerator.ts            # Realistic dynamic JWT/HTTP payload builder
└── App.tsx

```

---

## 5. Phased Implementation Plan for Antigravity

Instruct Antigravity to execute in strict vertical slices rather than generating everything in one pass:

1. **Phase 1 — Foundation & Visual Engine:** Scaffold Vite + React + TypeScript + Tailwind + Framer Motion. Build `TopologyCanvas`, `ActorNode`, `AnimatedEdge`, `PacketEnvelope`, `NarrativePanel`, and `TokenXRay`. Verify smooth Bezier packet animation, clickable packets, and Play/Pause/Step playback using **Chapter 1** and **Chapter 2** (including the animated $N \times M \to N + M$ mesh collapse).
2. **Phase 2 — Human & Machine Core (Chapters 3, 4, 5):** Implement OAuth/OIDC flow, RFC 7523 with the "Direct JWT vs. Token Exchange" toggle, and the GitHub Apps interactive downscoping builder + 3-way comparison.
3. **Phase 3 — Hardening & Agentic Scale (Chapters 6, 7, 8):** Implement the DPoP stolen-token simulation, the WAG 1,000-agent scaling + ID-JAG toggle + single-agent revocation, and the Chapter 8 Credential Broker capstone with the Prompt Injection toggle.
4. **Phase 4 — Polish & Community Sharing:** Add keyboard navigation (`Left`/`Right` arrow keys for steps, `Space` for play/pause), URL state syncing, dark/light mode polish, mobile fallback layout, and verify `npm run build` produces a clean static `dist/` folder ready for Vercel, DigitalOcean App Platform, or Google Cloud.

### Anti-Patterns to Explicitly Avoid

* **No walls of text:** Keep every step explanation under 50 words; move deeper technical nuance into clickable X-Ray tooltips or collapsible "Architect's Note" drawers.
* **No static diagrams:** Every chapter must animate packet flow on step change and respond interactively to at least one user control.
* **No generic boilerplate UI:** Avoid stock dashboard sidebars, marketing hero banners, or fake login forms. Open immediately on an interactive visual stage (with a subtle 1-click "Start the Story" entry on Chapter 1).
* **Technical accuracy guardrails:**
* Never label GitHub's `ghs_` Installation Access Token as a "symmetric key" — it is an **opaque bearer token** sent over TLS.
* Show GitHub Apps as capping **registrations** at 100 per account while allowing unlimited **installations**.
* In Chapter 7, emphasize that WAG (`typ: oauth-wag+jwt`) uses RFC 7523 `jwt-bearer`, enforces `(iss, sub)` authorization (never `nickname`), and forbids refresh tokens.



---

