# Trust Topology

An interactive visual explainer of human and machine authentication organized around one question a developer can carry through every chapter:

> **“Why would the receiver trust this request?”**

Follow one request at a time, predict the receiver’s decision before seeing the verdict, listen to pre-produced narration synchronized with actor and arrow spotlights (with an opt-in closable transcript and sound-off mode), and open the on-demand **Exchange Inspector** (`Verdict` → `See HTTP exchange` → `Inspect credential`) whenever you want primary evidence.

## Chapters

1. **How does an API recognize its caller?** · *API keys* (`Pattern · still in use`)
2. **What changes when services trust one issuer?** · *Issuers & access tokens* (`Historical example · Kerberos at MIT, 1988` · RFC 9068 §4 validation checks)
3. **How can a calendar app act for Alice?** · *Sign-in & delegated access* (`OAuth 2.0 · 2012 / OIDC · 2014 / PKCE · 2015`)
4. **How does a service prove who it is?** · *Signed client assertions* (`RFC 7523 · 2015`)
5. **Which credential should a pull-request bot use?** · *GitHub Apps, OAuth Apps, personal access tokens* (`Vendor case study · GitHub`)
6. **What makes a copied access token insufficient?** · *Proof of possession · DPoP* (`RFC 9449 · 2023`)
7. **Who is this short-lived agent acting for?** · *Workload & delegated identity* (`Internet-Draft · WAG-02 & ID-JAG-06`)
8. **Which credentials should enter the agent’s workspace?** · *Brokered access* (`Architecture example · WAG draft-02 + GitHub Apps`)

## Local Development & Static Build

```bash
npm install
npm run dev      # Starts Vite dev server at http://localhost:5173
npm test         # Exercises all chapter scenes and protocol regression cases
npm run build    # Type-checks and outputs static bundle + pre-produced audio into dist/
```

The generated `dist/` directory is 100% static (HTML, CSS, JS, and pre-produced `audio/*.mp3` narration tracks) and deploys cleanly to **Vercel**, **DigitalOcean App Platform (Static Site)**, or **Google Cloud Storage / Cloud Run**.

## Accessibility, Narration & Deep-Linking

* **Pre-produced audio & opt-in transcript:** Continuous-take neural MP3 narration per step in `public/audio/` with pre-buffering of the next scene, preserved chapter-level listening across beats, and a sound-off timed transcript mode.
* **Stationary exchange index & keyboard navigation:** Every active arrow has a keyboard-selectable row below the diagram; `←` / `→` step beats without hijacking `Space` on buttons; `prefers-reduced-motion` is honored automatically.
* **Deep links:** Every chapter and step syncs to `?chapter=<1-8>&step=<1-5>`, with a contextual **Copy link to this step** action in the step menu.

## V3 historical context and protocol examples

The chapters build on one another as teaching examples. Their trust patterns coexist. MIT described Kerberos for networked workstations in 1988. Early HTTP supported a simple retrieval request without authentication headers. HTTP/1.0 documented Basic in 1996. In 2006, HTTP Negotiate documented using SPNEGO with Kerberos or NTLM over HTTP. The signature example in Chapter 2 illustrates modern token verification. Kerberos uses tickets and generally relies on symmetric keys. [MIT Kerberos bibliography](https://web.mit.edu/~kerberos/papers.html) · [Original HTTP](https://www.w3.org/Protocols/HTTP/AsImplemented.html) · [HTTP/1.0 §11](https://www.rfc-editor.org/rfc/rfc1945#section-11) · [HTTP Negotiate](https://www.rfc-editor.org/rfc/rfc4559)

The examples use synthetic credentials and simulated HTTP exchanges. JWT signatures are illustrative. The DPoP thumbprint and access-token hash are checked against the example bytes. The baseline token issuance time is 2026-04-07 22:13:20 UTC. Chapters 7 and 8 illustrate specific draft revisions. [JWT access tokens](https://www.rfc-editor.org/rfc/rfc9068) · [Client assertion audiences](https://www.rfc-editor.org/rfc/rfc10070) · [DPoP](https://www.rfc-editor.org/rfc/rfc9449) · [WAG-02](https://www.ietf.org/archive/id/draft-carleton-workload-authz-grant-02.html) · [ID-JAG-06](https://www.ietf.org/archive/id/draft-ietf-oauth-identity-assertion-authz-grant-06.html)
