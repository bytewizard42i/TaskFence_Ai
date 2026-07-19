# TaskFence Ai broker container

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
- The first deployment uses the simulated provider and requires no credentials.
- A dedicated named volume stores only the persistent public-demo daily budget,
  so restarting the container cannot replenish that safety ceiling.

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

## Stop

```bash
docker compose --file docker/compose.yaml down
```

The action ledger remains in memory for the current hackathon demonstration.
Only the abuse-control budget is durable. Durable action-ledger storage must be
added explicitly with a migration and recovery test before TaskFence makes
broader persistence claims.
