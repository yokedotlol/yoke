# Changelog

All notable changes to Yoke are documented here.

> **Scope:** This changelog tracks the **Service (Worker + Client)** version. The CLI and MCP Server version independently via their own release tags (`cli/vX.Y.Z` and `mcp/vX.Y.Z`).

## [Unreleased]

### Added
- **UCP profile probe** — `/.well-known/ucp` (Universal Commerce Protocol) added to well-known endpoint probes (24 → 25). IANA provisional registration 2026-10-26; live deployment verified across Shopify storefronts (profile version 2026-08-25). Presence-only, no commerce-schema parsing.
- **Tencent EdgeOne Makers hosting fingerprint** — detects Tencent's EdgeOne Makers/Pages hosting via the `Server: edgeone makers` header (live-verified on Tencent's own trafficanalysis.edgeone.app, 2026-10-28). The EdgeOne CDN `Server: TencentEdgeOne` surface is intentionally not matched.
- **Well-known probe expansion (20 → 24)** — `/.well-known/mcp/catalog.json` (SEP-2127 canonical catalog path), `/ard.json` + `/.well-known/ard.json` (ARD alternate spelling, 157 publishers per neuronto census), `/.well-known/x402` (bare x402 payment manifest; `/.well-known/x402` outnumbers `/.well-known/x402.json` 902-to-80).
- **_x402 TXT probe** — IANA underscored registry entry (registered 2026-08-11; now draft-jeftovic-x402-dns-discovery-00).
- **RateLimit header awareness** — `RateLimit` + `RateLimit-Policy` (draft-ietf-httpapi-ratelimit-headers-11, RFC 9651 structured fields) added to the security-header audit as zero-weight situational checks.
- **schema.org 30.1 structured-data specs** — `DigitalProductPassport`, `EnvironmentalProductDeclaration`, `DeclarationOfConformity` validations; `Product` gains EU DPP recommended fields (`hasDigitalProductPassport`, `authorizedRepresentative`, `importer`, `recycledContentPercentage`, `substanceOfConcern`) + retail-feed fields (`consumerNotice`, `isOftenBoughtWith`, `specification`).
- **Rybbit privacy-respecting analytics** — open-source cookieless analytics (`rybbit.io`) added to third-party script detection.
- **MCP registry auth probe** — `/.well-known/mcp-registry-auth` (IANA filing #68, official MCP registry) added to well-known endpoint probes (19 → 20).
- **Agent.json label correction** — agents.txt/agents.json IANA filings #72-#77 were rejected 2026-03-16; probe kept, label corrected.
- **EmDash CMS fingerprint** — detects Cloudflare's Astro-based edge CMS via `/_emdash/` media paths (verified on blog.cloudflare.com).
- **schema.org 9.0 structured-data specs** — `Quiz`, `BoatTerminal`, `BoatReservation`, `BoatTrip` validations; `Product` gains `size` + `pattern` recommended fields.
- **Hostinger Tools WordPress plugin** — named detection for the #21 plugin by active installs (3M+, bundled with Hostinger hosting).
- **Agent-discovery probes** — `_agent` TXT (AID v=aid1 convention) added to underscored-DNS probes; `/.well-known/mcp-server` (draft-serra) + `/.well-known/agent.json` (ADP v1.1) added to well-known endpoint probes (17 → 19).

### Fixed
- **Aggregate-only request telemetry** — replaced per-request metadata rows and daily visitor hashes with hourly counters, and removes the legacy request table during cleanup.
- **Cached comparisons skip rate limits** — `/api/compare` now bypasses rate-limit credit when both analysis results are already cached.
- **Custom AI prompts honored** — browser and CLI prompt overrides now reach the selected model, and AI cache keys include the model and prompt.

### Documentation
- **CLI privacy and self-hosting accuracy** — disclosed custom-prompt transit, clarified that the dedicated satellite commands are not redirected by `YOKE_BASE_URL`, and reconciled the external data-source list with the code.
- **Consistent family navigation** — added the satellite links to Yoke's static, status, usage, API docs, and no-JavaScript surfaces.
- **Migration** — added `0007_request_aggregates.sql` for self-hosters.

## [2.4.0] — 2026-06-12

### Bug Fixes
- **SSE stream resilience** — streaming analysis now handles mid-stream reader failures gracefully, shows a usable error instead of a raw browser `TypeError`, and suppresses late errors after the `done` event.
- **Google Analytics false positive tightened** — GA detection now requires a real `gtag('config', ...)` call instead of matching arbitrary `gtag` function names.

### Cost Model & Testing
- **Global analysis budget in Docker** — Docker Compose now passes `GLOBAL_ANALYSIS_BUDGET` through to the Worker.
- **RateLimiterDO coverage** — added tests for sliding windows, persisted state across Durable Object eviction, garbage collection, and independent IP/endpoint buckets.

### Documentation
- **Version bump** — service packages and README badge updated to 2.4.0.
- **708 tests passing.**

## [2.3.1] — 2026-06-11

### Cost Model & Budget
- **Global daily analysis budget** — new `AnalysisBudgetDO` Durable Object with atomic increment and 00:00-UTC reset; default ceiling 3,000/day (env-tunable via `GLOBAL_ANALYSIS_BUDGET`). Wired into the cache-miss path with per-source labels (`curl`/`analyze`/`compare`/`badge`/`other`). Fail-open on DO infra errors.
- **Demand-gated badges** — cold-start badge requests are now pure reads: neutral "not yet scanned" with no background analysis trigger and no `badge_domains` seeding. Prevents crafted badge URLs from provoking expensive scans.
- **Badge cron sweep removed** — the hourly `badgeSweep` that re-analyzed every tracked badge domain is gone. Badges now refresh lazily on-view, capped by the global budget. The sweep helper and its admin endpoint were fully retired.
- **Stale-decay badges** — badges older than 30 days (env: `BADGE_STALE_DAYS`) render as neutral "stale — re-scan" instead of showing a misleading old score. Refresh-on-view triggers only for already-analyzed domains within the stale window.
- **Cost & Budget dashboard** — new usage panel section: analyses today / budget ceiling (live from DO), per-path breakdown (curl/analyze/compare/badge), badge refreshes, WhoisFreaks and PageSpeed call counts, cache hit-rate.
- **`endpoint_usage` moved off hot path** — per-request D1 UPSERT replaced with in-memory DO counters flushed hourly by the cron. Zero per-request D1 writes on the hot path.
- **`request_meta` write-amp fixed** — was inserting 1 row/request with infinite retention. Retention pruning (default 90 days via `REQUEST_META_RETENTION_DAYS`) added.
- **`tab_views` write-amp fixed** — switched from 1-INSERT-per-view to daily-aggregated `(tab, day)` UPSERT.

### Badge Caching
- **Smarter Cache-Control** — scored badges get `max-age=3600, stale-while-revalidate=86400`; cold/neutral badges get `max-age=60` so freshly-scanned domains flip fast.
- **`trackBadgeDomain` de-amped** — switched from `INSERT … ON CONFLICT DO UPDATE` (D1 write on every hit) to `INSERT OR IGNORE` (first-seen only).
- **`badge_domains` junk pruned** — `/api/cleanup` now removes badge_domains rows for domains that were never actually analyzed.

### Rate Limiting
- **Durable Object rate limiter** — new `RateLimiterDO` with feature-flagged activation; `checkRateLimitAuto` defaults to DO when bound, falls back to D1.
- **curl/JSON API rate-limited** — `GET /{domain}` content-negotiation path now shares the `/api/analyze` per-IP bucket.

### Bug Fixes
- **AI analysis cache TTL mismatch** — AI endpoints used a hardcoded 1-hour TTL when reading the analysis cache (which lives for 24 hours). After 1 hour, the AI tab would show "Domain not yet analyzed" even though valid cached data existed. Now uses `getAnalysisCacheTtlMs(env)` consistently.
- **NXDOMAIN empty state** — non-existent domains now show only the "Not Registered" banner with registration links, no tabs or panels.

### Self-Hosting
- **Docker DO rate limiter** — Durable Object rate limiter support added to Docker Compose setup.
- **Migrations** — `0003_badge_domains.sql` (yoke-stats), `0004_drop_domain_cache.sql` (yoke-cache), `0005_daily_counters.sql` (yoke-stats), `0006_tab_views_daily.sql` (yoke-stats).

### Other
- **SPA-aware legal page detection** — sitemap + body-match heuristics for legal/privacy/terms pages.
- **CLI `--fresh` flag** — force a fresh scan bypassing cache.
- **MCP OIDC trusted publishing** — npm publish via GitHub Actions OIDC, no more `NPM_TOKEN` secret.
- **704+ tests passing.**

## [2.3.0] — 2026-06-05

### Scoring
- **Signal dependency deduplication** — new `dependsOn` field on signal definitions prevents double-counting correlated absent signals. When a parent signal is absent, its dependent children skip their absent penalty. Five dependencies annotated: `hsts_preload→hsts`, `caa_iodef→caa_records`, `bimi_record→dmarc_reject`, `dmarc_rua→dmarc_reject`, `dmarc_subdomain_policy→dmarc_reject`. The DMARC cluster was the worst offender — a missing DMARC record was producing 4 separate absent penalties; now just 1.
- **goodPrevalence calibration** — 20 signals had placeholder `goodPrevalence: 1.0`. Real values computed from the D1 `domain_scores` table across 3,343 production domains. Only `ns_redundancy` legitimately remained at 1.0. Biggest corrections: `permissions_policy` 1.0→0.085, `caa_iodef` 1.0→0.068, `tls_rpt` 1.0→0.040. Security axis absent penalties reduced 20–49%.

### Bug Fixes
- **NXDOMAIN returns 422** — non-existent domains now return HTTP 422 with `DOMAIN_NOT_FOUND` code instead of HTTP 200 with partial results.
- **Badge axis validation** — invalid `?axis=` parameter returns 400 with the list of valid axes instead of silently defaulting.
- **Error response standardization** — all public API errors now use `jsonError()` helper returning `{ error, code, status }`.
- **Google Analytics false positive** — GA4 measurement ID regex tightened from `/G-[A-Z0-9]+/i` to `/['"]G-[A-Z0-9]{10,}['"]/`, requiring quoted context and minimum length to prevent matching CSS classes like `g-banner`.
- **Tailwind CSS false positive** — `tailwindcss` HTML pattern now requires `<link>`, `<script>`, or `<style>` tag context to prevent matching content text that mentions Tailwind.
- **Django false positive** — removed overly broad `x-frame-options:sameorigin` header match and generic `/django/i` HTML pattern (commit `8aee086`).
- **`/usage` admin route** — SPA route handler was intercepting `/usage` and serving an empty HTML shell before the request reached the admin dashboard. Removed `/usage` from the SPA page list.

### Self-Hosting
- **Docker env var bindings** — all 9 environment variables (`FLY_PROBE_URL`, `OPENROUTER_API_KEY`, `SHARE_SECRET`, `MAXMIND_ACCOUNT_ID`, `MAXMIND_LICENSE_KEY`, `BRANDFETCH_API_KEY`, `GOOGLE_API_KEY`, `ADMIN_KEY`, `DISABLE_ANALYTICS`) now wired through in `docker-compose.yml`.

### Documentation
- **Signal and test counts removed** — documentation no longer cites specific counts (150+ signals, 632+ tests) to avoid stale numbers.

### Testing
- **12 new scoring tests** — dependency deduplication coverage for parent-absent suppression, parent-present legitimate penalty, bulk DMARC child suppression, deductions breakdown, and registry consistency.
- **9 new detection tests** — Django and Tailwind true positive and false positive prevention.
- **632+ tests passing.**

## [2.2.0] — 2026-06-05

### Features
- **Composite modifier badge** — displays balance qualifier alongside the composite score based on axis standard deviation: ⚖️ Balanced (σ<8), ↕️ Uneven (σ 8–15), or 🔀 Lopsided (σ>15). Shows per-axis risk warnings when any axis tier is ≥2 below composite. New `compositeModifier` and `compositeStdDev` fields in the API response and `?summary` endpoint.
- **Circuit breakers** — KV-backed circuit breaker pattern for all 28 upstream API providers. Three states (closed → open → half-open) with per-provider thresholds (PageSpeed: 8 failures / 180s reset, default: 5 / 120s). Open circuits fail fast instead of waiting for timeouts. Degraded results cached with 10-minute TTL (vs 24h normal) so real data replaces them quickly. Yellow warning banner in the UI lists which data sources are temporarily unavailable. `_meta.degraded` array in API responses.
- **`DISABLE_ANALYTICS` env var** — self-hosters can set this to skip usage tracking (`trackUsage()` and tab view tracking). Rate limiting is unaffected. Added to the environment variable reference in the self-hosting guide.
- **AI model disclosure** — small attribution line ("Analysis by DeepSeek V3 via OpenRouter") below AI analysis results, matching the MaxMind GeoLite2 attribution style.

### Tech Stack Detection
- **256 technology fingerprints** — expanded from 35 in two rounds (35 → 169 → 256). 33 categories total including 9 new categories: Email Marketing, Form Builder, Reviews, Accessibility, Mapping, Personalization, CDP, Scheduling, and Database. All patterns written from scratch (MIT-compatible, no GPLv3 data).

### Improvements
- **`prefers-reduced-motion`** — CSS media query disables animations for users who prefer reduced motion.
- **MaxMind GeoLite2 attribution** — required attribution added to the IP geolocation map component.
- **LRU block cache** — `blockCache` in the worker capped at 1,024 entries to prevent unbounded memory growth.
- **Standardized error envelope** — new `jsonError(error, code, status)` helper; all public API errors now return `{ error, code, status }`.
- **Theme contrast fixes** — Botanical `--dim` changed to `#597351` (4.61:1) and Rosé `--dim` changed to `#7e6069` (4.93:1), both now pass WCAG AA ≥4.5:1.
- **SSE protocol documented** — block comment at the top of `analyze-stream.ts` documenting the streaming event format (`phase` → `result` → `done`/`error`).

### Documentation
- **Self-hosting guide consolidated** — merged two overlapping guides into one comprehensive document at `docs/SELF-HOSTING.md` covering all three deployment paths (Cloudflare Workers, Docker Compose, bare metal). Root `SELF-HOSTING.md` is now a thin pointer.
- **README refreshed** — updated counts: 256 fingerprints (was "100+"), 150+ scoring signals, 29 WAF providers (was "11+"), 25+ CMP patterns (was "13+"), 130 subdomain prefixes (was "157").
- **CLI and extension READMEs** — added `cli/README.md` and `extension/README.md` with installation, usage, configuration, and development instructions.
- **GitHub issues #5 and #7 closed** — circuit breakers and self-hosting docs.

## [2.1.0] — 2026-06-04

### Privacy & Security
- **IP addresses are now hashed** — user IPs from `cf-connecting-ip` are SHA-256 hashed with a daily-rotating salt before being stored in rate-limit tables (`endpoint_rate_limits`, `ai_rate_limits`). Raw IPs are never persisted. Rate limiting works identically — same IP produces the same hash within a 24-hour window.
- **Privacy policy rewritten** — new sections covering IP hashing, anonymous analytics, data retention, and GDPR. Updated from "we collect only the domain" to accurately describe rate-limit hashes, visitor counting, and request metadata.
- **SECURITY.md expanded** — added Data Handling section documenting the privacy-first approach.

### Features
- **Domain suggestion pills** — homepage now shows 10 randomly-selected domains from a curated list of 250+ across 15+ categories (tech, media, finance, gov, edu, gaming, security, etc.). Fully client-side — no server endpoint, no KV writes, works at any traffic level. Fresh selection on every page load.
- **`scripts/seed-domains.sh`** — self-hosters can populate their instance by running `./scripts/seed-domains.sh https://my-instance.example.com`. Reads from the same curated domain list, fires `/api/analyze` with configurable concurrency.
- **`?summary` compact API** — append `?summary=true` to any analysis to get a ~500-byte summary instead of the full ~94KB response. Returns composite score, tier, archetype, axis scores, and percentiles.
- **WordPress VIP detection** — detect WordPress VIP hosting via `x-vip-go` header, `x-powered-by` header, and HTML patterns (wpvip.com CDN references). Added to both `detectHosting()` patterns and `detectManagedHosting()`.

### Improvements
- **Brandfetch UA updated** — from spoofed `Mozilla/YokeBot/1.0` to proper `Yoke/2.0 (+https://yoke.lol)` identifying the official Brand Search API usage.
- **News RSS cache TTL** — bumped from 1h to 4h to reduce upstream request volume. News content doesn't change fast enough to warrant hourly re-fetches.
- **DATA-SOURCES.md** — added Terms/License column documenting the legal basis for every third-party API we consume.

### Accessibility
- **Skip navigation link** — keyboard-accessible skip-to-content link on all pages.
- **WCAG AA contrast** — all 12 themes now meet AA contrast ratios for text and interactive elements.
- **Keyboard navigation** — full keyboard support for collapsible panels, theme switcher, search, and all interactive elements.
- **ARIA attributes** — proper `aria-expanded`, `aria-label`, `role` attributes on interactive components.

### Bug Fixes
- **AI analytics accuracy** — usage tracking now fires after validation, captures real HTTP status codes instead of always recording 200.
- **SSL Labs JSON-LD** — corrected stale claim in structured data output.
- **Extension clipboard** — fixed `clipboard-write` permission in iframe-embedded extension context.
- **`/_/recent` fully removed** — endpoint deleted (not redirected), pre-launch so no backward compatibility needed.
- **VIP detection tests** — fixed tests that were calling `detectHosting()` with HTML (wrong parameter type); VIP header detection added to `HOSTING_PATTERNS`.

### Documentation
- **SECURITY.md** — new vulnerability reporting policy with scope, response times, and data handling section.
- **548 tests passing** — up from 498 (50 new tests for VIP detection, compact API, showcase feed).

## [2.0.0] — 2026-05-31

### Breaking Changes
- **Letter grades replaced with descriptive tiers** — composite score display now uses Excellent (≥90), Strong (≥78), Moderate (≥60), Weak (≥40), Critical (<40) instead of A+/A/B+/B/C+/C/D+/D/F. API field `grade` → `tier`, CLI JSON output field `grade` → `tier`. SSL grades, security header grades, and AI readiness grades remain as letter grades.
- **API response field changes** — `domain_score.grade` → `domain_score.tier`, `comparison.composite.grade1/grade2` → `tier1/tier2`, `/_/recent` → `/_/showcase` (popularity-based feed, `domains[]` replaces `lookups[]`), `/api/scoring` returns `tier_thresholds` instead of `grade_thresholds`
- **CLI v2.0.0 required** — reads `tier` field from API, old CLI versions will show empty grades

### UI Changes
- **Pill-shaped tier badges** — composite score badges now use pill-shaped badges with dynamic width to accommodate tier names
- **"Grade-Up Simulator" → "Level-Up Plan"** — renamed with updated tier-based UI
- **Tier Distribution chart** — usage page shows tier distribution instead of grade distribution

## [1.5.0] — 2026-05-29

### Removed
- **Mozilla Observatory integration** — removed redundant Observatory check; Yoke's native security header analysis (CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy, CORS) covers the same ground

### Features
- **Permissions-Policy header detection** — parses and evaluates browser feature permissions
- **Referrer-Policy analysis** — detects and scores referrer policy configuration
- **Resource Hints detection** — dns-prefetch, preconnect, preload, prefetch, modulepreload signals
- **Recursive DNS enumeration** — zone-walking and brute-force subdomain discovery endpoint
- **llms.txt self-analysis bypass** — Yoke no longer flags its own llms.txt as missing
- **AI prompt calibration** — domain expertise expanded for social verification, cookie security, server version, permissions/referrer policy, security.txt, redirect chains, PWA, robots.txt
- **Grade-Up Simulator improvements** — clean blocklist severity fixed (info → good), non-actionable signals filtered, org page labels show which page is missing
- **API version headers** — `X-Yoke-Version` and `X-Yoke-Min-Client` on all API responses; CLI warns when outdated
- **API docs expansion** — `/api/docs` now documents all 18 endpoints with rate limits and request formats

### Bug Fixes
- **TSC type errors resolved** — missing imports, ProgressState reset, ActionItem/GradeUpItem type compatibility, ArchetypeData weights type
- **SHARE_SECRET hardening** — removed dev fallback secret; worker now fails explicitly if SHARE_SECRET is not configured
- **ip-api.com HTTPS** — GeoIP fallback chain now prefers HTTPS sources (ipwho.is before ip-api.com)
- **Dead code removal** — removed legacy HealthScoreData type definitions

### Maintenance
- **Version sync** — all components aligned to 1.5.0
- **178 tests passing** — no regressions

## [1.4.0] — 2026-05-27

### Scoring Overhaul
- **106 detection signals** — expanded from 83 with 23 new signals: mixed content detection, canonical URL validation, subresource integrity checks, form action security, mobile app deep links, MTA-STS/BIMI email auth, DMARC policy granularity, RSS/Atom feeds, hreflang international targeting, favicon/title/meta description presence, ads.txt, CSP report-only detection
- **Scoring calibration** — steepened severity curve (info 92→85, low 80→70, medium 65→50, high 30→20), raised A threshold to ≥90, grade distribution now 35% A / 57% B / 4% C / 4% D (was 93% A / 7% B)
- **Fixed axis weights** — single weight set for all archetypes: Security (0.25), Infrastructure (0.25), Trust (0.20), Performance (0.18), Visibility (0.12)
- **Breach grade cap** — >100M breached accounts caps grade at B

### Features
- **Social verification advice** — AI prompt, Top Priorities panel, and scoring now surface rel="me" verification guidance when social accounts are found but not verified
- **AI prompt calibration** — 10 new domain expertise entries covering social verification, cookie security, server version disclosure, referrer/permissions policy, security.txt, redirect chains, PWA, robots.txt
- **Homebrew tap** — `brew install yokedotlol/tap/yoke` via GoReleaser-managed releases
- **CLI version flag** — `yoke --version` prints version, commit, and build date

### Bug Fixes
- **CSP double-count** — CSP was scored twice (security audit + raw headers); removed duplicate
- **Client weight sync** — DomainScore.tsx fallback weights and summary text now match fixed weights
- **Stale archetype note** — `/api/scoring` endpoint text updated for fixed weights
- **www. prefix** — stripped during domain normalization (worker + CLI)
- **Path in URL** — `/github.com/user` now 301-redirects to `/github.com`
- **/cli route** — browsers get SPA shell instead of 400 JSON error
- **Duplicate /install.sh** — removed dead route from index.ts
- **Title reset** — document title resets on logo click / home navigation
- **Fly proxy nil check** — PageSpeed response parsing guarded against malformed API responses
- **CLI exit codes** — API errors now consistently exit non-zero
- **CLI score --json** — outputs minimal `{domain, score, grade}` instead of full 55-key response
- **CLI good findings cap** — capped at 5 with "+N more passing" overflow
- **CLI compare errors** — failed domains show "Error" instead of "0/100 F"
- **Dead code** — removed deprecated `initFlyProbeUrl` function

### Developer Experience
- **Scoring integration tests** — 8 new tests covering grade boundaries, breach caps, CSP dedup, empty inputs
- **159 tests** passing (up from 151)
- **Check registry** — 26 Phase 2 checks extracted to individual files under `worker/src/checks/`

## [1.3.0] — 2026-05-23

### Features
- **Network Health panel** — Infrastructure tab gains DNS propagation (multi-resolver consistency), TCP connection timing (DNS/TCP/TLS breakdown via Fly probe), RIPE RIS routing data (ASN, prefix, BGP visibility & stability), and outage monitoring links (Downdetector, IsItDownRightNow). Surfaces DNS inconsistency and routing instability as domain signals and scoring findings. Compare view shows connection timing and routing stability differences. New external links to bgp.tools, HE BGP, and Downdetector on the Infrastructure tab.
- **Top Priorities engine** — replaced Key Findings with a ranked, actionable fix-it list with effort estimates and cross-axis insights
- **BYO API Key panel** — gear icon on AI tab opens advanced settings: API key input, model picker (Claude Sonnet 4, Opus 4, GPT-4o, o3, Gemini 2.5 Pro, Llama 4 Maverick), and live prompt editor; controls visible but disabled without a key to improve discoverability
- **BYO key UX copy** — clear "Why?" and "Privacy:" explanations in the panel; expanded `/privacy` page with full BYO key data handling details
- **Re-analyze button** — force a fresh analysis bypassing cache with one click
- **Social verification badges** — green (verified on homepage) and yellow (probe-discovered) indicators for discovered social accounts
- **RFC / documentation links** — AI Readiness checklist items link to specs (llmstxt.org, OpenAI crawler docs, schema.org, ANS spec); security headers link to MDN docs
- **Cache analysis panel** — Performance tab shows parsed Cache-Control directives, CDN cache status (Cloudflare/Vercel/CloudFront/Fastly), ETag/Last-Modified, Vary, effective TTL, and a verdict with issues
- **WAF detection** — identifies 11+ WAF providers (Cloudflare, Sucuri, Imperva, Akamai, AWS WAF, Barracuda, F5, DDoS-Guard, StackPath, Wordfence, ModSecurity) from headers, cookies, and HTML with confidence scoring
- **Trust signals** — aggregated trust hallmarks across security (HSTS preload, CSP, CAA, DNSSEC, WAF), identity (OV/EV certs, security.txt, bug bounty, DMARC enforcement), transparency (humans.txt, ads.txt, open source), and operational maturity (status pages, uptime monitoring, feedback tools, changelog widgets, trust badges)
- **SSL Labs deep link** — every SSL panel links directly to the full SSL Labs report
- **6 themes** — Dark (default), Light, Midnight, Nord, Solarized, High Contrast
- **Wildcard DNS detection** — random subdomain probe prevents false positives for ANS/DNS-AID agent discovery on domains with `*.domain` records
- **D1 cleanup endpoint** — `GET /api/cleanup` (admin-gated) clears stale cache, rate limits, and error logs
- **Domain comparison** — side-by-side scoring at `/compare/domain1/domain2` with overlaid radar, per-axis deltas, and key differences
- **83 detection signals** — expanded from 70 with 13 new signals extracted from existing data: open ports (Shodan), known vulnerabilities, cookie security, server version disclosure, referrer policy, permissions policy, HTTP-to-HTTPS redirect, redirect chain length, site unreachable, HTTP error response, security.txt, restrictive robots, PWA readiness
- **Fixed axis weights** — Security (0.25), Infrastructure (0.25), Trust (0.20), Performance (0.18), Visibility (0.12) replace per-archetype weight profiles for more consistent scoring
- **Breach grade cap** — domains with >100M breached accounts capped at B grade
- **Social verification** — Instagram and Threads added to rel="me" verification and footer links (7 platforms total)
- **Threads detection fix** — Threads accounts no longer misidentified as Mastodon due to generic Mastodon URL pattern

### Security
- **Worker-to-Fly auth** — optional `FLY_AUTH_SECRET` shared secret between the CF Worker and Fly probe; graceful degradation when unset
- **SSRF protection** — private IP blocking on redirect chains
- **Rate limiting** — per-endpoint D1-backed rate limits (30/hr analyze, 15/hr compare, 10/day AI)
- **Cache upsert** — `INSERT OR REPLACE` prevents UNIQUE constraint races on concurrent writes

### Performance
- **Code splitting** — React.lazy with 21 lazy chunks; initial JS reduced from 646KB to 213KB (67% reduction)
- **Clean landing page** — no auto-analyze on bare homepage load
- **`ctx.waitUntil`** — non-blocking background cache writes and analytics inserts
- **Go proxy timeouts** — read (10s), write (30s), idle (120s) server timeouts on the Fly probe
- **Timeout tuning** — per-check 30s timeout, Phase 2 deadline 50s, optimized for Cloudflare Workers paid plan
- **Port classification** — 8080/8443 removed from dangerous ports list (standard HTTP alternate ports)

### Infrastructure
- **Shared analysis core** — merged `analyze.ts` and `analyze-stream.ts` into a single `analyze/core.ts` pipeline; JSON and SSE endpoints are now thin wrappers with zero logic duplication
- **DoH fallback** — DNS resolution falls back from dns.google to cloudflare-dns.com on failure
- **Self-hosting support** — all URLs dynamic via `getBaseUrl(request, env)`; `BASE_URL` and `FLY_PROBE_URL` env vars for custom deployments
- **Zero `as any`** — full type safety across the entire codebase

### Bug Fixes
- **Browser title** — document title now resets when navigating home via logo click

### Developer Experience
- **Homebrew tap** — `brew install yokedotlol/tap/yoke` via GoReleaser-managed releases
- **CLI version flag** — `yoke --version` prints version, commit, and build date (injected by GoReleaser at release time)
- **`deploy.sh` in repo** — no longer gitignored; clean build + deploy in one command
- **Retired `build_combined.py`** — all SPA routing ported to TypeScript (`worker/src/spa.ts`)
- **Retired `QUICKSTART.md`** — self-hosting guide consolidated into README
- **151 tests** — scoring, detection, helpers, WHOIS, structured data
- **CHANGELOG.md** — you're reading it

## [1.0.0] — 2026-05-21

Initial release. 9-tab domain intelligence dashboard with 50+ data points.
