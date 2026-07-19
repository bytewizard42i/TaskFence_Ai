# Public Demo Safety, Alerting, and Automatic Shutdown

## Current truth

The TaskFence broker container is running privately on the Hostinger VPS and is
reachable only through `127.0.0.1` on that server. The public website is not yet
connected to it. The production public-demo switch defaults off.

The broker-side safety controls in this document are implemented and tested.
The n8n email workflow is designed but not yet connected, so no email-delivery
claim should be made until that workflow passes its own end-to-end test.

## Plain-English behavior

TaskFence uses a layered safety circuit:

1. **Observe:** reduced security events are published when a request is too
   large, has the wrong browser origin, exceeds a visitor limit, saturates the
   concurrency limit, exhausts the daily allowance, or loses access to its
   safety database.
2. **Record:** a subscriber writes those events to a durable SQLite outbox.
3. **Alert:** an optional dispatcher sends HMAC-signed event messages to a
   private n8n webhook. n8n will verify the signature and email John.
4. **Trip:** a critical event opens the circuit immediately. Repeated warnings
   inside the configured time window also open it.
5. **Contain:** while open, every new public provider run fails closed. The
   circuit state survives container restarts.
6. **Recover deliberately:** there is no browser reset endpoint. An operator
   must inspect the server status and supply an exact confirmation phrase to
   the offline reset command. Resetting the circuit preserves the current daily
   usage count and the security-event evidence.

Email is deliberately downstream of containment. If n8n, SMTP, DNS, or the
internet is unavailable, the local circuit breaker can still stop provider
calls and the unsent alert remains in the outbox.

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

## Enforced limits

| Boundary | Default production value | Failure behavior |
| --- | ---: | --- |
| Public demo switch | Off | HTTP 503 before request parsing or provider access |
| Exact browser origin | Required | HTTP 403 and warning event |
| Request body | 16 KiB | HTTP 413 and warning event |
| Runs per client window | 10 per hour | HTTP 429 and warning event |
| Concurrent runs | 3 | HTTP 503 and warning event |
| Admitted runs per UTC day | 50 | HTTP 429, critical event, persistent circuit trip |
| Repeated warnings | 20 within 10 minutes | Persistent circuit trip |
| Safety-database failure | No fallback | HTTP 503 and critical event |

The daily counter is intentionally conservative: an admitted malformed request
can consume a slot even if it never reaches an Ai model or provider. This can
reduce availability under attack, but it favors a bounded bill over optimistic
availability. Cloudflare Turnstile and edge rate limiting will reduce that
denial-of-service risk before the public route is enabled.

## Data minimization

Security events do not include:

- an IP address or raw forwarding header
- a browser prompt or request body
- an OpenAI or Stripe credential
- a provider response
- a Fence nonce, signing key, or full receipt

The webhook payload contains only its schema version, source, event identifier,
event type, severity, occurrence time, and a fixed plain-English summary.

## Signed n8n subscriber

When configured, TaskFence sends JSON to the approved webhook with:

- `X-TaskFence-Event-Id`, for n8n idempotency
- `X-TaskFence-Signature: sha256=<hex digest>`, an HMAC-SHA256 signature of the
  exact request body

The n8n workflow must:

1. receive the webhook only on its private Docker network or through protected
   HTTPS;
2. recompute and compare the HMAC before reading event fields;
3. reject duplicates by event identifier;
4. send a concise email with severity, event type, time, and summary;
5. return a successful status only after the workflow accepts responsibility
   for delivery.

TaskFence retries failed webhook delivery with exponential backoff. Delivered
events remain evidence in SQLite; a failed webhook never closes the circuit.

## Operator commands

From a source checkout with the safety database path configured:

```bash
bun run --cwd apps/broker safety:status
```

The reset command refuses to act unless the exact confirmation phrase is
present:

```bash
bun run --cwd apps/broker safety:reset -- \
  I_UNDERSTAND_THIS_REENABLES_THE_PUBLIC_DEMO
```

On the container host, use the bundled administrative artifact through an
explicit `bun` entry point. Keep the public-demo switch off while investigating
and resetting a trip so continuing attack traffic cannot immediately retrip it.

## Defense layers still required before RealDeal is public

- Cloudflare Tunnel, with no public VPS application port
- Cloudflare Turnstile, verified server-side and single-use
- edge bot protection and rate limiting
- the private n8n email workflow and one deliberate alert test
- an internal daily ceiling chosen from measured OpenAI run cost
- one emergency-drill recording that proves circuit trip, email, refusal, and
  deliberate reset

References:

- [Ubuntu firewall guidance](https://documentation.ubuntu.com/server/how-to/security/firewalls/)
- [Docker Compose services and health checks](https://docs.docker.com/reference/compose-file/services/)
- [n8n documentation](https://docs.n8n.io/)
- [n8n security audit](https://docs.n8n.io/hosting/securing/security-audit/)
