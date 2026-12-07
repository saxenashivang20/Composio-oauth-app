# OAuth Setup Guides for Agent Builders

A web app that tells a developer building an AI agent **how hard it is to get an OAuth app ready, and approved, for a given third-party app**. It covers the effort involved, how long the provider makes you wait, what can block approval, and which steps an agent can do versus a person.

A developer types an app name or website (for example `Gmail` or `hubspot.com`). If the library already has a guide, it opens immediately. If not, an agent researches the provider live and writes a shareable guide in which every claim cites a source and carries a confidence level.

Built for the **Composio "APM Integrations" take-home assignment**. Read the [Handover status](#handover-status) section first.

---

## Table of contents

1. [The assignment](#the-assignment)
2. [Handover status](#handover-status)
3. [Setup and running locally](#setup-and-running-locally)
4. [How it works](#how-it-works)
5. [Project structure](#project-structure)
6. [Data formats](#data-formats)
7. [Key decisions](#key-decisions)
8. [Limitations and known issues](#limitations-and-known-issues)
9. [Remaining work](#remaining-work)
10. [Deployment](#deployment)
11. [Cost and performance](#cost-and-performance)

---

## The assignment

Source: Composio's Notion page "APM Integrations - Take-home Assignment".

**The problem:** a developer building an AI agent wants their users to connect an app such as Gmail, Slack or Salesforce. To do that they usually have to register their own OAuth app with the provider and often get it approved before launch. Today they piece the process together from scattered docs and emails to the provider, and they can't tell whether it will take an hour or weeks of review, or what will block approval.

**The task:** build a working experience that gives clear, actionable guidance for setting up an OAuth app and getting it approved. The long-term goal is a library of guides for 100 OAuth apps. A developer submits an app's name or website and an agent generates a shareable guide in real time, including for apps not in the library. For the take-home, only a few varied apps plus the live generation flow are required.

**After reading a guide, a developer should understand:**
- How easy or difficult it is to get their OAuth app ready.
- The likely time and effort, including any wait for approval.
- Requirements and nuances that could affect their setup.
- What an agent can do for them and where they need to take over.

**Deliverables:**
1. Demonstrate the experience on a few real apps with different setup challenges, and be ready to generate a guide live for an unfamiliar app the reviewers submit.
2. Check a sample of the guidance against real sources or setup attempts, and show what was learned, corrected, or could not be verified.
3. Submit a link to the working experience, a source repository, and a short README with setup instructions, key decisions, and limitations.

**Evaluation:** "understanding of the developer's problem, useful guidance, sound judgment about evidence, and thoughtful use of agents."

**Budget:** 6-8 hours. A focused working slice is enough. No paid accounts or completed provider approvals are needed. Keep credentials out of the submission.

**Reference links from the brief:**
- https://docs.composio.dev/toolkits/managed-auth
- https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app

---

## Handover status

| Area | Status |
|---|---|
| Next.js app scaffold, TypeScript, Tailwind | ✅ Done |
| Research agent (web search + fetch, live progress stream) | ✅ Ran end to end on a free OpenRouter model (GitHub). ⚠️ **Claude path not yet run** (no API credits) |
| Structured guide writing (Zod schema + structured outputs) | ✅ Ran on OpenRouter; ⚠️ Claude path not yet run |
| Deterministic citation audit | ✅ Ran on real output (caught uncited claims, see Limitations) |
| AI provider picker: Claude / Gemini / OpenRouter | ✅ Done (icon picker in the generator) |
| Composio managed-app lookup (directory snapshot 2026-12-06) | ✅ Done |
| Home page (search, live log, guide library cards) | ✅ Done |
| Guide page (all sections, sources, audit, research log, regenerate) | ✅ Done |
| Markdown export (`/guides/<slug>/markdown`) | ✅ Done |
| Methodology page (`/methodology`) | ✅ Done |
| `npx tsc --noEmit` and `npx next build` | ✅ Both pass, no warnings |
| **Seed guides in `data/guides/`** | ❌ **Not generated yet (needs an API key)** |
| **Human verification files in `data/verification/`** | ❌ **Not done (deliverable #2)** |
| Deployment to Vercel | ❌ Not done |
| Git | Committed and pushed to GitHub |

**Current blocker:** the Claude account has no API credits, so the Claude path (the intended production path, with hosted web search) has never run end to end. For prototyping, the app can use free Gemini or OpenRouter models instead; see [Choosing an AI provider](#choosing-an-ai-provider).

---

## Setup and running locally

**Requirements:** Node.js 20+ (built with Node 22.18, npm 11.5) and credentials for at least one AI provider: Claude (API key or `ant auth login`), Gemini, or OpenRouter.

```bash
npm install
cp .env.example .env.local     # then edit .env.local
npm run dev                    # http://localhost:3000
```

`.env.local`:

```bash
ANTHROPIC_API_KEY=sk-ant-...          # Claude (paid); server-side only
GEMINI_API_KEY=                       # optional: free Gemini tier (Google AI Studio)
OPENROUTER_API_KEY=                   # optional: free OpenRouter models
AI_PROVIDER=                          # optional default: anthropic | gemini | openrouter
ACCESS_CODE=                          # optional: require a code before live generation (protects a public demo)
MAX_GENERATIONS_PER_HOUR=6            # optional: per-IP limit on live generations
```

Instead of an Anthropic key, you can sign in with `ant auth login` (Anthropic CLI). The SDK picks up that profile automatically on a local machine. Don't leave `ANTHROPIC_API_KEY=` empty in `.env.local`: an empty value still overrides the `ant` login.

### Choosing an AI provider

The generator shows a small logo picker (Claude, Gemini, OpenRouter) next to the search box. Hover a logo to see the model and its limits. The choice is remembered in the browser and sent with each request; the server falls back to its default if the chosen provider isn't configured. `GET /api/providers` lists what's configured (no secrets).

| Provider | Model (default) | Cost | Research tools |
|---|---|---|---|
| Claude | `claude-opus-5-5` | Paid (API credits) | Anthropic-hosted `web_search` + `web_fetch` |
| Gemini | `gemini-3.5-flash`, falls back to `gemini-flash-latest`, `gemini-3.5-flash-lite` | Free tier | Our own `fetch_url` tool, no search |
| OpenRouter | `nvidia/nemotron-3.5-super-vl:free` + free fallbacks | Free (50 requests/day on a free account) | Our own `fetch_url` tool, no search |

Gemini and OpenRouter appear only when their key is set; Claude is always offered. Override model lists with `GEMINI_MODELS` / `OPENROUTER_MODELS` (comma-separated). The free providers are for prototyping: without a search tool the model starts from docs URLs it already knows and follows links, so guides are thinner than Claude's.

`.env*` files are gitignored, except `.env.example`. **Never commit a key.**

**Other commands:**

```bash
npx tsc --noEmit      # type check
npx next build        # production build
npm run lint
```

**Generate a guide without the UI** (dev server running):

```bash
curl -N -X POST localhost:3000/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"query":"Gmail"}'
# add "force": true to regenerate an existing guide
```

The response is a Server-Sent Events stream. The guide is saved to `data/guides/<slug>.json` when the run finishes.

---

## How it works

```
User types "Gmail"
      │
      ▼
POST /api/generate ── cached guide exists? ──yes──► redirect to /guides/gmail
      │ no
      ▼
Phase 1  RESEARCH  (Claude Opus 5.5 + server-side web_search / web_fetch)
      │   streams events to the browser: searches, pages read, reasoning summaries
      │   output: a markdown research dossier plus the list of URLs actually seen
      ▼
Phase 2  WRITE THE GUIDE  (second Claude call, structured outputs against a Zod schema)
      │   may cite ONLY a numbered list of retrieved sources
      ▼
Phase 3  AUDIT  (plain TypeScript, no LLM)
      │   checks every citation against what was actually retrieved
      ▼
Add Composio managed-app status (static lookup) ──► save JSON ──► /guides/gmail
```

The phases below describe the Claude path. The Gemini/OpenRouter path (`src/lib/agent-compat.ts`) has the same three phases over an OpenAI-compatible chat API: research uses a server-side `fetch_url` tool (public http(s) only; private and internal addresses are refused) with up to 10 turns and 12 fetches, writing uses `response_format` JSON schema plus Zod validation with one repair round (also triggered when claims marked documented/reported cite no source), and the audit is identical.

### Phase 1: Research (`src/lib/agent.ts` → `research()`)
- Model `claude-opus-5-5`, adaptive thinking with `display: "summarized"` (the summaries are shown live), effort `high`.
- Tools: `web_search_20260318` (max 10 uses) and `web_fetch_20260318` (max 12 uses, 25k tokens per page). These are Anthropic-hosted server tools, so there is no tool code of our own to run.
- A manual loop handles `pause_turn`, resuming when a long server-tool turn pauses (up to 6 turns).
- The prompt (`src/lib/prompts.ts` → `RESEARCH_SYSTEM`) is a checklist: identity and developer portal, registration requirements, what works before approval, what triggers production review, scopes, protocol facts, gotchas, and agent vs. human tasks. It prefers official docs, uses community sources for real-world wait times, and must tag every statement `[official]`, `[community]` or `[inferred]`.
- Every URL seen is recorded as either `fetched` (read in full) or `search_result` (snippet only).

### Phase 2: Write the guide (`synthesize()`)
- Same model, effort `medium`, `output_config.format = betaZodOutputFormat(GuideSchema)`, so the output must match the schema.
- Input: the dossier plus a numbered SOURCE LIST. The prompt (`SYNTH_SYSTEM`) forbids facts not in the dossier and forbids citing sources outside the list.
- The output is checked again with `GuideSchema.safeParse`.

### Phase 3: Audit (`auditGuide()`)
This is deterministic code. For each source in the guide it records whether the agent fetched it, saw it only in search results, or never retrieved it. For each `evidence` object in the guide:
- citations to source ids that don't exist are removed;
- a claim marked `documented` or `reported` with no retrieved source behind it is downgraded to `inferred`;
- a claim marked `documented` that cites only non-official sources becomes `reported`.

Every correction is saved in `audit[]` and shown at the bottom of the guide page.

### Confidence levels
| Level | Meaning |
|---|---|
| `documented` (shown as "docs") | Stated in an official provider page the agent retrieved |
| `reported` ("community") | Only community or third-party sources say it |
| `inferred` | The agent's own reasoning; no source states it directly |
| human `confirmed` / `corrected` / `unverifiable` | From `data/verification/*.json`, added by a person |

The model can never mark a claim "verified". Only a person can, through the verification files.

### Composio managed-app status (`src/lib/composio.ts`)
- This is a static snapshot (2026-12-06) of the **139 toolkits with a Composio-managed OAuth app**, plus a notable subset of the 548 "bring your own app" toolkits, taken from https://docs.composio.dev/toolkits/managed-auth.
- The guide shows one of three states: **managed** (you can skip registration while building), **bring_your_own**, or **not_listed** (not found in the snapshot; assume you need your own app).
- Composio's guidance, which the guide page summarises: managed apps work in production but share rate-limit quota, show Composio's branding on the consent screen and allow only a fixed scope set. Switch to your own app for higher volume, your own branding, extra scopes or self-hosted instances.

---

## Project structure

```
.
├── data/
│   ├── guides/                 # one GuideRecord JSON per app (the library), committed (EMPTY at handover)
│   └── verification/           # human verification JSON per app (EMPTY at handover)
├── src/
│   ├── app/
│   │   ├── layout.tsx          # header / footer
│   │   ├── page.tsx            # home: Generator + guide library cards
│   │   ├── methodology/page.tsx
│   │   ├── api/generate/route.ts       # POST, SSE stream; cache check, rate limit, access code, provider
│   │   ├── api/providers/route.ts      # GET, configured AI providers for the picker
│   │   └── guides/[slug]/
│   │       ├── page.tsx                # guide view
│   │       └── markdown/route.ts       # GET, Markdown export
│   ├── components/
│   │   ├── Generator.tsx       # client: input, provider picker, SSE reader, live log, redirect on done
│   │   ├── ProviderIcons.tsx   # minimal Claude / Gemini / OpenRouter marks
│   │   └── ui.tsx              # badges, evidence chips, legend, section
│   └── lib/
│       ├── agent.ts            # research → write guide → audit (the core; Claude path + orchestrator)
│       ├── agent-compat.ts     # Gemini / OpenRouter path (OpenAI-compatible API + fetch_url tool)
│       ├── providers.ts        # provider registry, availability, default
│       ├── prompts.ts          # system prompts for both phases
│       ├── schema.ts           # Zod GuideSchema + GuideRecord / Verification types
│       ├── composio.ts         # managed-auth snapshot + lookup
│       ├── store.ts            # read/write JSON (data/guides, falls back to OS temp dir)
│       └── markdown.ts         # guide → Markdown
├── .env.example
└── next.config.ts              # cacheComponents on; ships data/** with server functions
```

**Next.js 16 notes** (this version differs from older Next.js; see `AGENTS.md`):
- `cacheComponents: true` is on. Pages that read the guide store at request time do so inside a `<Suspense>` boundary and call `await connection()`. Keep that pattern, or the build fails with blocking-route errors.
- `params` is a Promise (`PageProps<"/guides/[slug]">`, `RouteContext<...>`). These types are generated by `next dev`, `next build` or `npx next typegen`.
- `fs` calls in `store.ts` carry `/*turbopackIgnore: true*/` comments so the whole project isn't traced into the build. `outputFileTracingIncludes` ships `data/**` instead.
- The bundled docs are in `node_modules/next/dist/docs/`.

---

## Data formats

**`data/guides/<slug>.json`** (`GuideRecord` in `src/lib/schema.ts`):
- `guide`: the structured guide (`GuideSchema`): `app_name`, `provider`, `developer_portal_url`, `one_line_verdict`, `difficulty` (easy, moderate, hard or very_hard), `time` {hands_on, approval_wait, total_to_production}, `can_start_before_approval`, `approval` {...}, `oauth_facts[]`, `prerequisites[]`, `steps[]` (each with `owner`: agent, developer or provider), `scopes[]`, `gotchas[]` (severity info, warning or blocker), `if_blocked[]`, `agent_can_do[]`, `human_must_do[]`, `open_questions[]`, `sources[]`. Most items carry an `evidence` {confidence, source_ids}.
- `retrieval`: source id → `fetched`, `search_result` or `not_retrieved`.
- `audit`: the audit corrections; `research_log` {searches, fetches}; `composio` status; `usage` (tokens, searches, fetches); `model`, `generated_at`, `duration_ms`, `query`.

**`data/verification/<slug>.json`** (`Verification`). Written by hand, and shown on the guide page and in the library as "human-checked":

```json
{
  "slug": "github",
  "verified_at": "2026-12-07",
  "method": "Created a GitHub OAuth app in developer settings and ran an authorization-code flow against localhost.",
  "checks": [
    { "claim": "No review needed for OAuth apps", "result": "confirmed", "note": "App was usable immediately.", "source": "https://docs.github.com/..." },
    { "claim": "Access tokens expire after 8 hours", "result": "corrected", "note": "True only for GitHub Apps with expiring tokens enabled; classic OAuth app tokens don't expire." }
  ],
  "takeaways": ["The agent conflated GitHub Apps and OAuth Apps; prompt now asks it to name the app type explicitly."]
}
```

The file name must match the guide's slug: lowercase, with hyphens.

---

## Key decisions

1. **Scope: approval time and blockers come first, not just registration steps.** Most registration screens are easy. What hurts developers is not knowing whether there is a 1-day or 8-week review ahead (Google restricted scopes plus a security assessment, Salesforce partner programs, LinkedIn partner-only APIs). The guide leads with difficulty, *hands-on time vs. time waiting on the provider*, and what blocks approval.
2. **Every claim carries evidence, and code checks it.** The model's own confidence isn't trusted. A code audit enforces that "docs" claims rest on official pages the agent actually retrieved. This is the answer to "sound judgment about evidence".
3. **Research and guide-writing are two separate calls.** Research needs free-form tool use. The guide needs a fixed schema. Splitting them keeps structured output reliable and lets the writing step see only a fixed source list.
4. **Composio context comes from a lookup, not the model.** Whether the developer can skip registration by using Composio's managed app is the most useful practical shortcut, and it is a fact we can get exactly right from Composio's directory.
5. **Messages API with Anthropic-hosted web tools, not Managed Agents.** This is a fixed, code-driven sequence of steps and the tools run on Anthropic's side, so a single Next.js route deploys anywhere (Vercel) with no sandbox or session to manage.
6. **Model:** `claude-opus-5-5` for both phases. Research runs at effort `high` (thoroughness matters) and writing at `medium`. Server-side refusal fallback (`server-side-fallback-2026-07-01`, `fallbacks: "default"`) is enabled.
7. **Storage is JSON files in the repo.** The curated library is versioned and reviewable in pull requests. There is no database to run, which suits a 6-8 hour slice.
8. **"Agent can do" is deliberately conservative.** Research, drafting privacy-policy or reviewer text and filling in configuration count as agent work. Account ownership, legal entities, payments, ID checks and demo videos stay with a person.

---

## Limitations and known issues

- **Free providers produce weaker guides.** No search tool, so the model guesses docs URLs (many 404 in testing). In the first OpenRouter run the model marked claims "documented" but cited no source ids, so the audit downgraded everything to `inferred`. The synthesis prompt and a repair round now address this; not yet re-tested.
- **Claude path not yet run end to end** (no API credits). Likely first-run issues:
  - The `contentBlock` stream event handling in `research()` reads server-tool blocks with loose typing. Check that searches and fetches appear in the live log.
  - `betaZodOutputFormat(GuideSchema)` with a schema this large: if the API rejects part of it, simplify the schema. For example, `.describe()` is fine, but avoid numeric constraints.
  - Long runs: research can take 1-3 minutes. `maxDuration = 300` is set on the route.
- **No hands-on verification inside the agent.** It reads public pages only and can't see consoles behind a login, so steps inside the portal may be stale.
- **Approval durations are often community-reported**, not official. They are shown as ranges and labelled "community".
- **Storage on Vercel:** the deployed filesystem is read-only, so guides generated at runtime go to the OS temp directory. They persist per instance only and are lost on redeploy. Commit good guides to `data/guides/` to keep them, or move to Vercel Blob or KV.
- **Rate limiting is in memory** (per instance). It is good enough for a demo, not for production. Set `ACCESS_CODE` on any public deployment.
- **Slug matching is simple.** `slugify()` turns "Google Mail" and "Gmail" into different slugs, so a cached guide might be missed and the app researched again. The saved slug comes from the canonical `app_name` the model returns.
- **The Composio snapshot is dated.** The bring-your-own list is only a subset, so `not_listed` doesn't mean Composio lacks the toolkit.
- No automated tests.

---

## Remaining work

Do these in order.

1. **Do one real Claude run.** Add API credits (or an `ANTHROPIC_API_KEY`), pick Claude in the generator, and generate **GitHub** first, since it's the simplest. Fix any runtime issues (see Limitations). Until then, Gemini/OpenRouter can be used to exercise the UI and pipeline.
2. **Generate the seed library** of apps with deliberately different challenges:
   - **GitHub**: easy, self-serve, no review (note: OAuth Apps vs GitHub Apps).
   - **Slack**: moderate; works in your own workspace immediately, while Marketplace review is optional and only needed for public listing.
   - **Gmail / Google**: hard; restricted scopes need verification plus a CASA security assessment, which takes weeks and may cost money. Test mode allows 100 users and refresh tokens expire after 7 days.
   - **Salesforce**: Connected App/External Client App; AppExchange security review if listing.
   - One **non-Composio-managed** app, for example **Xero** or **Shopify**.
   - Optionally **LinkedIn** (partner-gated APIs) or **Microsoft 365** (publisher verification and admin consent).

   The "facts" listed above are hypotheses for the verification step. Do not paste them into guides.
3. **Verification (deliverable #2).** For 3-4 guides, check 4-6 key claims each against the provider's live docs, and for GitHub and Google, by actually creating the OAuth app. Write `data/verification/<slug>.json`. Record **corrections honestly**, because those are the most valuable part, then add takeaways and any prompt fixes they lead to.
4. **Feed what you learn back into `src/lib/prompts.ts`.** For example: require the agent to name the app type (GitHub App vs OAuth App), and to distinguish "listing in a marketplace" from "allowing external users". Regenerate affected guides with `"force": true`.
5. **Commit** (`git add -A && git commit`). `data/guides/*.json` and `data/verification/*.json` should be committed.
6. **Deploy** (below) and test a live generation on the deployed URL with an app not in the library.
7. **Optionally update this README** with the verification findings summary and the deployed link.

---

## Deployment

**Vercel (recommended):**
1. Push the repo to GitHub and import it in Vercel. The framework preset is detected automatically.
2. Set environment variables: `ANTHROPIC_API_KEY` and/or `GEMINI_API_KEY` / `OPENROUTER_API_KEY` (at least one), and `ACCESS_CODE` (strongly recommended for a public link).
3. `/api/generate` sets `maxDuration = 300`. Make sure the plan or fluid compute allows functions to run for 300 seconds.
4. The committed `data/**` is shipped with every server function through `outputFileTracingIncludes`.

Any Node host running `npm run build && npm start` also works. A writable filesystem means generated guides persist in `data/guides/`.

---

## Cost and performance

These are estimates; check them on the first runs using the `usage` stored in each guide JSON.
- Per new guide: about 10 searches and 10 page fetches, very roughly 100-300k input tokens and 10-25k output tokens on Opus 5.5 ($4 / $20 per million tokens). That works out to about **$0.50-$1.50 per guide**, plus web search charges.
- Time: about 1-3 minutes. Cached library guides load instantly and cost nothing.
- To cut cost: lower research effort to `medium`, reduce `max_uses`, or lower `max_content_tokens` on `web_fetch`.
