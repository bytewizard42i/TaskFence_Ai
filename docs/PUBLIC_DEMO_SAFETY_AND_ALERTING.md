# Public Demo Safety, Alerting, and Automatic Shutdown

> **Current-status authority:** See the [documentation index](README.md) for
> the concise current implementation matrix. This document retains dated drill
> evidence and operational detail that should not be mistaken for the current
> deployment summary by itself.

## Current truth

The TaskFence broker container is running privately on the Hostinger VPS and is
reachable publicly only through the outbound Cloudflare Tunnel at
`https://api.taskfence.me`. The public website is connected to that gateway.
The production public-demo switch still defaults off in source, but the
reviewed deployment explicitly enables its bounded RealDeal demonstration.

Cloudflare is now authoritative for TaskFence.me, and the reviewed Vercel web
records are proxied through the Free plan. A production Managed Turnstile
widget accepts only `taskfence.me` and `www.taskfence.me`. Its browser-visible
site key is stored in Vercel Production, while the private secret exists only
inside protected operator storage and the private broker runtime.

The RealDeal purchase path uses a real OpenAI agent and Stripe's sandbox. The
agent receives proposal-only tools and never receives the Stripe credential.
The adapter creates external Stripe test-mode state, but it cannot move real
money.

The broker-side safety controls in this document are implemented and tested.
A pinned n8n 2.30.5 container and the active verified-alert workflow are
deployed privately on the same VPS Docker network. The n8n editor binds only to
VPS localhost. Gmail OAuth is attached with compose-and-send consent, invalid
signatures return HTTP 401, and a controlled signed alert reached the approved
Proton recipient. The broker-to-n8n connection is active, and the final
controlled drill proved that the durable outbox marks an alert delivered only
after the Gmail workflow acknowledges it. The public route is enabled only
behind the exact-origin and Managed Turnstile edge gates.

## Plain-English behavior

TaskFence uses a layered safety circuit:

1. **Observe:** reduced security events are published when a request is too
   large, has the wrong browser origin, exceeds a visitor limit, saturates the
   concurrency limit, exhausts the daily allowance, loses access to its safety
   database, or crosses a configured verified-audience milestone.
2. **Record:** a subscriber writes those events to a durable SQLite outbox.
3. **Alert:** an optional dispatcher sends HMAC-signed event messages to a
   private n8n webhook. n8n verifies the signature and emails John with both a
   plain-English explanation and a technical record containing the reduced
   event fields.
4. **Trip:** a critical event opens the circuit immediately. Repeated warnings
   inside the configured time window also open it.
5. **Contain:** while open, every new public provider run fails closed. The
   circuit state survives container restarts.
6. **Recover deliberately:** there is no browser reset endpoint. An operator
   must inspect the server status and supply an exact confirmation phrase to
   the offline reset command. Resetting the circuit preserves the current daily
   usage count and the security-event evidence.

Verified-audience milestones are notification-only events. Reaching 20, 100,
500, or 1,000 approximate client buckets sends John a useful traffic signal,
but does not count toward the repeated-warning shutdown threshold. Normal
growth is not an attack. Rate-limit, concurrency, origin, body-size, budget,
and storage anomalies retain their existing containment behavior.

Email is deliberately downstream of containment. If n8n, SMTP, DNS, or the
internet is unavailable, the local circuit breaker can still stop provider
calls and the unsent alert remains in the outbox.

The public website includes an illustrative operator-notification readout so
judges can understand this private path without exposing its private data. The
readout is explicitly labeled as an example: it does not query the alert
outbox or Gmail delivery history, and displaying it does not claim that an
email was sent.

## Verification evidence

The final `security-final` container image passed an isolated shutdown drill on
July 19, 2026. The drill deliberately supplied three invalid browser origins to
a temporary broker configured with a warning threshold of three. Each attempt
was denied with HTTP 403. The persistent circuit then opened with reason
`repeated-security-anomalies`, the next exact-origin provider request was denied
with HTTP 503, four reduced alerts remained in the durable outbox, and the
admitted daily request count remained zero. No OpenAI or Stripe credential was
attached to the drill container.

The real private broker remained separate, healthy, disabled for public
provider runs, and unaffected by the temporary drill.

The private broker was subsequently upgraded through the side-by-side release
`input-guard-20260719-8126cea`. The running image
`taskfence-ai-broker:8126cea` strictly rejects free-form prompts, custom
amounts, and every unprescribed public request field before Turnstile, budget
admission, Ai execution, or provider access. After the upgrade, the broker and
n8n containers were both healthy, the public-demo switch remained off, the
security circuit remained closed, and both services still listened only on VPS
localhost.

On July 19, 2026, the private n8n alerting runtime was deployed without
restarting the broker. The server verification showed both containers healthy,
the broker on `127.0.0.1:3100`, n8n on `127.0.0.1:5678`, and exactly one
workflow named `TaskFence Ai - Verified Security Alert Email`. The deployed n8n
image identifier was
`sha256:450853cd21a2ce36587c4c860eb26927c1ceba9496bf55f4c213b5d3a6dc8c6f`.
The first live drill exposed and corrected an empty-HTTP-200 rejection path.
The corrected workflow returned HTTP 401 with the generic code `invalid_alert`
for a deliberately invalid signature, then returned HTTP 202 after delivering
a valid reduced test alert through Gmail.

The same drill disproved the original assumption that n8n workflow static data
could provide durable rapid-replay deduplication. n8n documents that facility as
experimental and potentially unreliable under high-frequency execution. The
workflow therefore does not claim to own idempotency. TaskFence's atomic SQLite
outbox, keyed by event identifier, is the authoritative replay and retry layer.

The final broker-originated drill queued event
`17f86d4f-65a1-41ea-aa64-c28a31b76275`. The outbox reported one pending event,
then zero pending and one delivered after n8n completed the Gmail step. The
public-demo circuit remained closed throughout the drill. John independently
confirmed that the resulting test email arrived at the approved recipient.

On July 20, 2026, commit `494ad26` added privacy-preserving verified-audience
milestones. All 131 repository tests, every TypeScript check, and the complete
core, broker, and web production builds passed before deployment. The active
n8n workflow was backed up, updated to accept the reduced
`verified-client-milestone-reached` event, republished, restarted, and verified
healthy with its existing Gmail credential intact.

A private isolated post-verification-boundary drill then supplied 20 reserved
documentation addresses to the deterministic agent and simulated provider. Its
private database recorded 20 unique HMAC fingerprints, reached milestone 20
exactly once, delivered one email through n8n, left zero pending alerts, and
kept the circuit closed. The drill used no OpenAI, Stripe, or production
Turnstile request and did not touch the production counter.

The production broker was upgraded side by side to image
`taskfence-ai-broker:494ad26` after a consistent safety-database backup. After
cutover, the broker and n8n were healthy with zero restarts, the Cloudflare
Tunnel remained running, the prior admitted-run and delivered-alert evidence
remained intact, and the new audience counter began at zero. The public health
endpoint returned HTTP 200. A missing-Turnstile request returned HTTP 403 and
left the new audience counter at zero, proving that only Turnstile-verified
clients enter it.

## Enforced limits

| Boundary | Reviewed deployment value | Failure behavior |
| --- | ---: | --- |
| Public demo switch | On in the reviewed deployment; source default remains off | HTTP 503 before request parsing or provider access when disabled |
| Exact browser origin | Required | HTTP 403 and warning event |
| Request body | 16 KiB | HTTP 413 and warning event |
| Runs per client window | 5 per hour | HTTP 429 and warning event |
| Concurrent runs | 2 | HTTP 503 and warning event |
| Admitted runs per UTC day | 20 | HTTP 429, critical event, persistent circuit trip |
| Approximate verified-audience markers | 20, 100, 500, 1,000 | One email per reached marker, no circuit trip |
| Repeated warnings | 20 within 10 minutes | Persistent circuit trip |
| Safety-database failure | No fallback | HTTP 503 and critical event |

The daily counter is intentionally conservative: an admitted malformed request
can consume a slot even if it never reaches an Ai model or provider. This can
reduce availability under attack, but it favors a bounded bill over optimistic
availability. Cloudflare Turnstile, the exact-origin gate, bounded request
shape, per-client throttling, and the persistent circuit reduce that
denial-of-service risk while the public route is active.

## Data minimization

Security events do not include:

- an IP address or raw forwarding header
- a browser prompt or request body
- an OpenAI or Stripe credential
- a provider response
- a Fence nonce, signing key, or full receipt

For audience milestones, TaskFence derives a keyed HMAC fingerprint from the
trusted client identifier only after Turnstile verification. It durably stores
that one-way fingerprint and the first-seen time, not the raw address. A
repeated fingerprint is counted once. VPNs, carrier networks, shared offices,
and changing addresses mean this is an approximate count of verified client
buckets, not a claim of exact human identity.

Operational request logs use the same closed-data principle. The broker emits
only a fixed route identifier, random request identifier, occurrence time,
outcome class, HTTP status, and duration. The logger API cannot accept a raw
request, response body, caught error, client address, prompt, provider result,
nonce, credential, or receipt. Logging failures are swallowed downstream of
enforcement so an unavailable log sink cannot change a policy decision.

The structured logger was deployed in side-by-side release
`safe-logging-20260719-7880c7a` as image
`taskfence-ai-broker:7880c7a`. A controlled live check sent a harmless marker
inside a request while the public switch remained off. The route returned HTTP
503, the log recorded only its fixed operational fields, and the request marker
did not appear in Docker logs. The broker and n8n remained healthy, private,
and bound only to VPS localhost.

The webhook payload contains only its schema version, source, event identifier,
event type, severity, occurrence time, and a fixed plain-English summary.

Each approved email presents that reduced payload in two layers. The
plain-English section explains what happened and why John received the message.
Its recommended-action section provides event-specific operator guidance rather
than generic advice. The technical section preserves severity, event
type, UTC occurrence time, event identifier, source, schema version, and the
signed delivery path for diagnosis and correlation. Audience milestones state
explicitly that they are a traffic clue, not proof of an attack and not an
automatic circuit trip.

## Signed n8n subscriber

When configured, TaskFence sends JSON to the approved webhook with:

- `X-TaskFence-Event-Id`, for broker idempotency and operator correlation
- `X-TaskFence-Signature: sha256=<hex digest>`, an HMAC-SHA256 signature of the
  exact request body

The n8n workflow must:

1. receive the webhook only on its private Docker network or through protected
   HTTPS;
2. recompute and compare the HMAC before reading event fields;
3. send a concise email with severity, event type, time, and summary;
4. return a successful status only after the workflow accepts responsibility
   for delivery.

The tracked workflow artifact implements these rules and deliberately ships
without credentials and inactive by default. The reviewed private deployment
has a separately configured, active copy with its Gmail OAuth credential and
recipient retained outside Git.
It reads the Webhook node's raw binary body, recomputes HMAC-SHA256 with Node's
built-in `crypto` module, compares equal-length digests with
`timingSafeEqual`, rejects unexpected payload properties, and acknowledges the
event only after the Gmail node succeeds. The recipient, encryption key, HMAC
secret, and Gmail OAuth credential remain outside Git.

TaskFence retries failed webhook delivery with exponential backoff. Delivered
events remain evidence in SQLite; a failed webhook never closes the circuit.
The dispatcher serializes delivery and an event identifier can occupy only one
outbox row. A transport failure after Gmail accepts a message but before the
broker receives n8n's acknowledgment is inherently ambiguous and can cause a
duplicate alert on retry. Every message includes the stable event identifier so
the operator can correlate that edge case. Containment never depends on email.

## Operator commands

From a source checkout with the safety database path configured:

```bash
bun run --cwd apps/broker safety:status
```

The alert drill refuses to queue an email unless the operator supplies its
exact confirmation phrase:

```bash
bun run --cwd apps/broker safety:test-alert -- \
  I_UNDERSTAND_THIS_SENDS_A_REAL_TEST_ALERT
```

Inside the deployed broker container, run the bundled artifact explicitly:

```bash
docker exec taskfence-ai-broker bun \
  /app/enqueue-security-alert-drill.js \
  I_UNDERSTAND_THIS_SENDS_A_REAL_TEST_ALERT
```

The command queues one reduced event labelled as a controlled drill. It does
not enable the public route, trip the circuit breaker, or include client data.

The reset command refuses to act unless the exact confirmation phrase is
present:

```bash
bun run --cwd apps/broker safety:reset -- \
  I_UNDERSTAND_THIS_REENABLES_THE_PUBLIC_DEMO
```

On the container host, use the bundled administrative artifact through an
explicit `bun` entry point. Keep the public-demo switch off while investigating
and resetting a trip so continuing attack traffic cannot immediately retrip it.

## Active public RealDeal defense layers

- a healthy outbound-only Cloudflare Tunnel, with no public VPS application
  port and only `api.taskfence.me` routed to the private broker service
- the production Turnstile secret installed only on the private broker, paired
  with the Vercel site key, browser component, and fail-closed Siteverify
  enforcement for the explicit hostname allowlist and action
- an explicit CORS allowlist for `https://taskfence.me` and
  `https://www.taskfence.me`; absent and unlisted origins fail closed
- per-visitor throttling, concurrency control, a persistent global daily
  ceiling, and the emergency circuit breaker

## Remaining public-demo hardening

- final Cloudflare edge bot-protection and rate-limit review
- periodic review of the internal daily ceiling against measured OpenAI run
  cost and judging demand
- one emergency-drill recording that proves circuit trip, email, refusal, and
  deliberate reset

References:

- [Ubuntu firewall guidance](https://documentation.ubuntu.com/server/how-to/security/firewalls/)
- [Docker Compose services and health checks](https://docs.docker.com/reference/compose-file/services/)
- [n8n documentation](https://docs.n8n.io/)
- [n8n security audit](https://docs.n8n.io/hosting/securing/security-audit/)
- [Cloudflare Turnstile server-side validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
