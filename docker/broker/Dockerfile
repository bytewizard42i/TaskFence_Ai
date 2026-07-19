# syntax=docker/dockerfile:1

# Build against the exact Bun release recorded in the repository packageManager
# field. The final runtime stage receives only the bundled broker artifact.
FROM oven/bun:1.3.14-slim AS taskfence_broker_build
WORKDIR /workspace

# Copy manifests first so dependency installation remains cached until the
# dependency graph actually changes.
COPY package.json bun.lock tsconfig.base.json ./
COPY apps/broker/package.json apps/broker/tsconfig.json ./apps/broker/
COPY apps/web/package.json ./apps/web/
COPY packages/core/package.json packages/core/tsconfig.json ./packages/core/

RUN bun install --frozen-lockfile

# Only the enforcement core and broker sources are required for this image.
COPY apps/broker/src ./apps/broker/src
COPY apps/broker/scripts ./apps/broker/scripts
COPY packages/core/src ./packages/core/src

RUN bun run build:core && bun run build:broker

FROM oven/bun:1.3.14-slim AS taskfence_broker_runtime
WORKDIR /app

ENV NODE_ENV=production \
    TASKFENCE_BROKER_PORT=3100

LABEL org.opencontainers.image.title="TaskFence Ai Broker" \
      org.opencontainers.image.description="Fail-closed authority enforcement gateway for bounded Ai actions" \
      org.opencontainers.image.source="https://github.com/bytewizard42i/TaskFence_Ai" \
      org.opencontainers.image.licenses="Apache-2.0"

COPY --from=taskfence_broker_build --chown=bun:bun \
  /workspace/apps/broker/dist/index.js \
  /app/index.js
COPY --from=taskfence_broker_build --chown=bun:bun \
  /workspace/apps/broker/dist/manage-public-demo-safety.js \
  /app/manage-public-demo-safety.js
COPY --from=taskfence_broker_build --chown=bun:bun \
  /workspace/apps/broker/dist/enqueue-security-alert-drill.js \
  /app/enqueue-security-alert-drill.js

# The immutable application filesystem remains read-only. This one owned
# directory is reserved for the persistent daily public-demo budget database.
RUN mkdir -p /data && chown bun:bun /data

# The official Bun image provides this unprivileged account. The TaskFence
# broker never needs root privileges or Linux capabilities at runtime.
USER bun

EXPOSE 3100/tcp
VOLUME ["/data"]
STOPSIGNAL SIGTERM

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=4 \
  CMD ["bun", "-e", "fetch('http://127.0.0.1:3100/health').then(response => { if (!response.ok) process.exit(1); }).catch(() => process.exit(1));"]

ENTRYPOINT ["bun", "/app/index.js"]
