# TaskFence Ai broker container

> **Status:** Docker package implemented and deployed for the public hackathon
> gateway. Local defaults remain deterministic; the reviewed hosted environment
> selects OpenAI plus Stripe sandbox through protected server-only settings.

This package runs only the TaskFence enforcement broker. The public Next.js
interface remains on Vercel, while the broker can run beside a local agent or
on the private Hostinger launchpad.

## Security defaults

- The process runs as the unprivileged `bun` user.
- The root filesystem is read-only.
- Every Linux capability is removed.
- Privilege escalation is disabled.
- The published port binds only to `127.0.0.1` on the host.
- No Docker socket, home directory, repository, or secret file is mounted.
- A clean local start uses the simulated provider and requires no credentials.
- The reviewed production environment explicitly selects Stripe sandbox and
  supplies OpenAI and Stripe test credentials outside the image.
- A dedicated named volume stores persistent public-demo budget, circuit, and
  alert-outbox state, so restarting the container cannot erase those controls.

## Local start

```bash
cp docker/taskfence-broker.env.example docker/taskfence-broker.env
chmod 600 docker/taskfence-broker.env
docker compose --file docker/compose.yaml up --detach --build
curl --fail http://127.0.0.1:3100/health
```

The broker remains private to the host until an approved HTTPS gateway or
tunnel is connected. Do not change the port binding to `0.0.0.0` merely to make
the service public.

## Outbound-only Cloudflare Tunnel

The optional third Compose layer runs the pinned Cloudflare connector on the
same private Docker network as the broker. It publishes no VPS port. Cloudflare
routes only the remotely configured `api.taskfence.me` hostname to
`http://taskfence-broker:3100`, and the final unmatched ingress rule returns
HTTP 404.

Prepare the ignored token file directly on the approved VPS:

```bash
cp docker/taskfence-cloudflared.env.example docker/taskfence-cloudflared.env
chmod 600 docker/taskfence-cloudflared.env
```

Store the remotely managed Tunnel token as `TUNNEL_TOKEN`. Then start the
broker, private alert subscriber, and outbound connector together:

```bash
docker compose \
  --file docker/compose.yaml \
  --file docker/compose.alerting.yaml \
  --file docker/compose.tunnel.yaml \
  up --detach
```

`TUNNEL_TOKEN` is consumed from the environment and does not belong in the
Compose command, repository, image, or process arguments. Keep the broker's
host mapping on `127.0.0.1`; Cloudflare reaches it by Docker service name.

## Stop

```bash
docker compose \
  --file docker/compose.yaml \
  --file docker/compose.alerting.yaml \
  --file docker/compose.tunnel.yaml \
  down
```

The purchase authority ledger uses SQLite with a process-local in-memory
database for the current hackathon run service. The separately configured
public safety database is durable across restarts. Durable cross-run purchase
authority and receipt-key storage require explicit migrations and recovery
tests before TaskFence makes broader persistence claims.

## Private n8n safety-alert subscriber

The alerting extension runs n8n on the same private Docker network as the
broker in the reviewed production deployment. Its tracked template remains
inactive until deliberately imported and configured. The editor binds only to
VPS localhost, and the broker reaches the production webhook through the
private hostname `n8n`.

Prepare the ignored host-only environment file, then start both compose files:

```bash
cp docker/taskfence-n8n.env.example docker/taskfence-n8n.env
chmod 600 docker/taskfence-n8n.env
docker compose \
  --file docker/compose.yaml \
  --file docker/compose.alerting.yaml \
  up --detach --build
```

For a new environment, import
`docker/n8n/taskfence-security-alert-workflow.json`, attach John's approved
Gmail OAuth credential to the Gmail node, and activate the workflow only after
the invalid-signature and valid-signature tests pass. The broker's atomic
SQLite outbox owns event idempotency and retry state. n8n verifies the signed
reduced payload, sends the email, and returns success only after Gmail accepts
delivery; it does not use experimental workflow static data as a durable
deduplication store.

The broker host-only environment then uses:

```dotenv
TASKFENCE_SECURITY_ALERT_WEBHOOK_URL=http://n8n:5678/webhook/taskfence-security-alerts
TASKFENCE_SECURITY_ALERT_WEBHOOK_HMAC_SECRET=<same-random-secret-as-n8n>
```

After both containers are healthy, an operator can prove the complete durable
outbox path with one clearly labelled email drill:

```bash
docker exec taskfence-ai-broker bun \
  /app/enqueue-security-alert-drill.js \
  I_UNDERSTAND_THIS_SENDS_A_REAL_TEST_ALERT
docker exec taskfence-ai-broker bun \
  /app/manage-public-demo-safety.js status
```

The second command must show zero pending alerts and an increased delivered
count. The drill never enables the public-demo route or changes circuit state.

Reach the private n8n editor from John's workstation with an SSH tunnel:

```bash
ssh -L 5678:127.0.0.1:5678 root@<TASKFENCE_VPS_HOST>
```

Then open `http://127.0.0.1:5678`. The localhost binding must remain in place
until an authenticated Cloudflare administrative route is explicitly added.
