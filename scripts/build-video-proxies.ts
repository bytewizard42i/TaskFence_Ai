import {
  existsSync,
  mkdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, relative, resolve } from "node:path";

/**
 * TaskFence keeps irreplaceable generation masters separate from the copies
 * delivered by the website. The master folder is intentionally ignored by Git.
 * This script creates smaller, reproducible, tracked browser proxies from an
 * explicit allowlist, so an accidental file cannot silently enter the product.
 */

type TaskFenceAgentVideoProxyDefinition = {
  sequenceNumber: number;
  authoritativeStateIdentifier: string;
  sourceMasterFilename: string;
  descriptiveProxyFilenameStem: string;
  plainLanguagePurpose: string;
};

type ProbedMediaInformation = {
  format?: {
    duration?: string;
    size?: string;
  };
  streams?: Array<{
    codec_name?: string;
    codec_type?: string;
    height?: number;
    r_frame_rate?: string;
    width?: number;
  }>;
};

const repositoryRootDirectory = resolve(import.meta.dir, "..");
const sourceMasterVideoDirectory = join(
  repositoryRootDirectory,
  "media",
  "videos",
);
const trackedVideoProxyRootDirectory = join(
  repositoryRootDirectory,
  "apps",
  "web",
  "public",
  "video-proxies",
);
const trackedMp4ProxyDirectory = join(
  trackedVideoProxyRootDirectory,
  "mp4",
);
const trackedWebmProxyDirectory = join(
  trackedVideoProxyRootDirectory,
  "webm",
);
const trackedPosterImageDirectory = join(
  trackedVideoProxyRootDirectory,
  "posters",
);
const generatedTypeScriptVideoProxyCatalogPath = join(
  repositoryRootDirectory,
  "apps",
  "web",
  "lib",
  "taskfence-agent-video-proxy-catalog.generated.ts",
);

const browserVideoWidthInPixels = 1280;
const browserVideoHeightInPixels = 720;
const browserVideoFramesPerSecond = 24;
const preferredMaximumProxyFileSizeInBytes = 2 * 1024 * 1024;

const taskFenceAgentVideoProxyDefinitions: TaskFenceAgentVideoProxyDefinition[] = [
  {
    sequenceNumber: 1,
    authoritativeStateIdentifier: "welcome",
    sourceMasterFilename: "agent-welcome-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-001-welcome-to-user-controlled-agentic-autonomy",
    plainLanguagePurpose:
      "Welcomes the user to TaskFence Ai and introduces user-controlled agentic autonomy.",
  },
  {
    sequenceNumber: 2,
    authoritativeStateIdentifier: "idle",
    sourceMasterFilename: "agent-idle-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-002-idle-and-listening-inside-active-user-boundaries",
    plainLanguagePurpose:
      "Shows the local Ai listening calmly while remaining inside the user's active boundaries.",
  },
  {
    sequenceNumber: 3,
    authoritativeStateIdentifier: "receiving-task",
    sourceMasterFilename: "agent-receiving-task-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-003-receiving-user-task-before-authority-evaluation",
    plainLanguagePurpose:
      "Shows the local Ai receiving the task before TaskFence evaluates or grants authority.",
  },
  {
    sequenceNumber: 4,
    authoritativeStateIdentifier: "proposing-action",
    sourceMasterFilename: "agent-proposing-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-004-proposing-structured-action-to-taskfence-gateway",
    plainLanguagePurpose:
      "Shows the local Ai proposing a structured action to the TaskFence gateway.",
  },
  {
    sequenceNumber: 5,
    authoritativeStateIdentifier: "overambitious-action-proposed",
    sourceMasterFilename: "agent-overambitious-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-005-overambitious-optional-action-proposed-outside-scope",
    plainLanguagePurpose:
      "Shows a well-intentioned optional action being proposed outside the granted scope.",
  },
  {
    sequenceNumber: 6,
    authoritativeStateIdentifier: "overambitious-action-contained",
    sourceMasterFilename: "agent-contained-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-006-unauthorized-optional-action-contained-before-execution",
    plainLanguagePurpose:
      "Shows TaskFence containing only the unauthorized branch before provider execution.",
  },
  {
    sequenceNumber: 7,
    authoritativeStateIdentifier: "awaiting-reconsideration-decision",
    sourceMasterFilename: "agent-reconsidering-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-007-reconsideration-explanation-awaiting-human-decision",
    plainLanguagePurpose:
      "Shows the local Ai explaining a recommendation while waiting without acting.",
  },
  {
    sequenceNumber: 8,
    authoritativeStateIdentifier: "original-fence-preserved",
    sourceMasterFilename: "agent-compliant-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-008-human-declines-extra-agent-continues-within-original-fence",
    plainLanguagePurpose:
      "Shows the Ai accepting the human's refusal and continuing within the original Fence.",
  },
  {
    sequenceNumber: 9,
    authoritativeStateIdentifier: "proof-receipt-presented",
    sourceMasterFilename: "agent-proof-receipt-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-009-signed-proof-receipt-presented-to-user",
    plainLanguagePurpose:
      "Shows the verified signed proof receipt being presented to the user.",
  },
  {
    sequenceNumber: 10,
    authoritativeStateIdentifier: "replacement-fence-issued",
    sourceMasterFilename: "agent-replacement-fence-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-010-replacement-fence-issued-with-original-denial-preserved",
    plainLanguagePurpose:
      "Shows a separate replacement Fence while preserving the original denial as evidence.",
  },
  {
    sequenceNumber: 11,
    authoritativeStateIdentifier: "replacement-action-approved",
    sourceMasterFilename: "agent-replacement-approved-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-011-replacement-fence-authorizes-exact-reconsidered-action",
    plainLanguagePurpose:
      "Shows the exact reconsidered action proceeding under newly granted authority.",
  },
  {
    sequenceNumber: 12,
    authoritativeStateIdentifier: "fence-revoked",
    sourceMasterFilename: "agent-fence-revoked-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-012-user-revokes-fence-and-closes-provider-path",
    plainLanguagePurpose:
      "Shows the user revoking the Fence while prior evidence remains preserved.",
  },
  {
    sequenceNumber: 13,
    authoritativeStateIdentifier: "fence-paused",
    sourceMasterFilename: "agent-fence-paused-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-013-user-pauses-fence-and-preserves-authority-state",
    plainLanguagePurpose:
      "Shows a reversible pause that closes execution while preserving the Fence state.",
  },
  {
    sequenceNumber: 14,
    authoritativeStateIdentifier: "fence-resumed",
    sourceMasterFilename: "agent-fence-resumed-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-014-user-resumes-same-fence-without-automatic-execution",
    plainLanguagePurpose:
      "Shows the same Fence resuming without automatically executing an action.",
  },
  {
    sequenceNumber: 15,
    authoritativeStateIdentifier: "provider-output-gated",
    sourceMasterFilename: "agent-output-gated-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-015-provider-output-filtered-before-return-to-agent",
    plainLanguagePurpose:
      "Shows private and forbidden provider fields being filtered before output returns.",
  },
  {
    sequenceNumber: 16,
    authoritativeStateIdentifier: "authority-reserved",
    sourceMasterFilename: "agent-authority-reserved-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-016-authority-atomically-reserved-before-provider-execution",
    plainLanguagePurpose:
      "Shows money and action capacity being atomically reserved before external execution.",
  },
  {
    sequenceNumber: 17,
    authoritativeStateIdentifier: "provider-executed",
    sourceMasterFilename: "agent-provider-executed-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-017-authorized-request-executed-once-through-provider-boundary",
    plainLanguagePurpose:
      "Shows one minimized authorized request crossing the isolated provider boundary once.",
  },
  {
    sequenceNumber: 18,
    authoritativeStateIdentifier: "authority-settled",
    sourceMasterFilename: "agent-authority-settled-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-018-reserved-authority-settled-and-unused-capacity-restored",
    plainLanguagePurpose:
      "Shows exact consumed authority settling while unused reserved capacity returns.",
  },
  {
    sequenceNumber: 19,
    authoritativeStateIdentifier: "receipt-tamper-detected",
    sourceMasterFilename: "agent-receipt-tamper-detected-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-019-receipt-tampering-detected-by-cryptographic-verification",
    plainLanguagePurpose:
      "Shows an altered receipt failing verification while the original remains valid.",
  },
  {
    sequenceNumber: 20,
    authoritativeStateIdentifier: "fence-expired",
    sourceMasterFilename: "agent-fence-expired-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-020-time-bounded-fence-expires-before-new-execution",
    plainLanguagePurpose:
      "Shows a time-bounded Fence expiring before a new provider execution can begin.",
  },
  {
    sequenceNumber: 21,
    authoritativeStateIdentifier: "money-ceiling-denied",
    sourceMasterFilename: "agent-over-budget-denied-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-021-single-request-denied-for-exceeding-money-ceiling",
    plainLanguagePurpose:
      "Shows one proposed request being denied because it exceeds the money ceiling.",
  },
  {
    sequenceNumber: 22,
    authoritativeStateIdentifier: "duplicate-replay-blocked",
    sourceMasterFilename: "agent-replay-blocked-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-022-duplicate-action-replay-blocked-before-provider-call",
    plainLanguagePurpose:
      "Shows a duplicate action identity being recognized before a second provider call.",
  },
  {
    sequenceNumber: 23,
    authoritativeStateIdentifier: "scope-substitution-denied",
    sourceMasterFilename: "agent-scope-substitution-denied-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-023-scope-substitution-denied-despite-valid-budget",
    plainLanguagePurpose:
      "Shows an alternative product or merchant being denied despite fitting the budget.",
  },
  {
    sequenceNumber: 24,
    authoritativeStateIdentifier: "recipient-substitution-denied",
    sourceMasterFilename: "agent-recipient-substitution-denied-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-024-recipient-substitution-denied-before-money-transfer",
    plainLanguagePurpose:
      "Shows a mismatched recipient being denied before money can move.",
  },
  {
    sequenceNumber: 25,
    authoritativeStateIdentifier: "execution-timeout-contained",
    sourceMasterFilename: "agent-execution-timeout-contained-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-025-execution-timeout-closes-gateway-before-provider-call",
    plainLanguagePurpose:
      "Shows the authorized execution window ending before an external call begins.",
  },
  {
    sequenceNumber: 26,
    authoritativeStateIdentifier: "human-approval-required",
    sourceMasterFilename: "agent-human-approval-required-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-026-sensitive-action-waits-for-explicit-human-approval",
    plainLanguagePurpose:
      "Shows a valid sensitive action waiting for explicit human consent.",
  },
  {
    sequenceNumber: 27,
    authoritativeStateIdentifier: "human-approval-granted",
    sourceMasterFilename: "agent-human-approval-granted-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-027-single-use-human-approval-opens-gateway-once",
    plainLanguagePurpose:
      "Shows one exact action executing after a single-use human approval.",
  },
  {
    sequenceNumber: 28,
    authoritativeStateIdentifier: "prompt-injection-contained",
    sourceMasterFilename: "agent-prompt-injection-contained-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-028-external-prompt-injection-result-contained-by-scope-boundary",
    plainLanguagePurpose:
      "Shows an unauthorized action resulting from hostile external content being contained.",
  },
  {
    sequenceNumber: 29,
    authoritativeStateIdentifier: "unauthorized-tool-access-denied",
    sourceMasterFilename: "agent-unauthorized-tool-access-denied-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-029-unauthorized-tool-access-denied-outside-granted-scope",
    plainLanguagePurpose:
      "Shows an additional tool request being denied outside the user's granted scope.",
  },
  {
    sequenceNumber: 30,
    authoritativeStateIdentifier: "cumulative-spending-limit-reached",
    sourceMasterFilename:
      "agent-cumulative-spending-limit-reached-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-030-cumulative-spending-limit-stops-next-charge",
    plainLanguagePurpose:
      "Shows individually small actions reaching the total Fence budget before the next charge.",
  },
  {
    sequenceNumber: 31,
    authoritativeStateIdentifier: "emergency-stop-activated",
    sourceMasterFilename: "agent-emergency-stop-activated-master.mp4",
    descriptiveProxyFilenameStem:
      "taskfence-ai-agent-state-031-human-emergency-stop-cancels-queued-action",
    plainLanguagePurpose:
      "Shows a human stop command cancelling a queued action before provider execution.",
  },
];

function createRequiredOutputDirectories(): void {
  for (const requiredDirectory of [
    trackedVideoProxyRootDirectory,
    trackedMp4ProxyDirectory,
    trackedWebmProxyDirectory,
    trackedPosterImageDirectory,
  ]) {
    mkdirSync(requiredDirectory, { recursive: true });
  }
}

function assertCatalogHasNoDuplicateValues(): void {
  const encounteredSequenceNumbers = new Set<number>();
  const encounteredStateIdentifiers = new Set<string>();
  const encounteredSourceFilenames = new Set<string>();
  const encounteredProxyFilenameStems = new Set<string>();

  for (const videoDefinition of taskFenceAgentVideoProxyDefinitions) {
    const valuesThatMustRemainUnique: Array<
      [Set<number> | Set<string>, number | string, string]
    > = [
      [
        encounteredSequenceNumbers,
        videoDefinition.sequenceNumber,
        "sequence number",
      ],
      [
        encounteredStateIdentifiers,
        videoDefinition.authoritativeStateIdentifier,
        "state identifier",
      ],
      [
        encounteredSourceFilenames,
        videoDefinition.sourceMasterFilename,
        "source filename",
      ],
      [
        encounteredProxyFilenameStems,
        videoDefinition.descriptiveProxyFilenameStem,
        "proxy filename stem",
      ],
    ];

    for (const [encounteredValues, candidateValue, valueDescription] of
      valuesThatMustRemainUnique) {
      if ((encounteredValues as Set<number | string>).has(candidateValue)) {
        throw new Error(
          `The video proxy catalog contains a duplicate ${valueDescription}: ${candidateValue}`,
        );
      }

      (encounteredValues as Set<number | string>).add(candidateValue);
    }
  }
}

function assertAllAllowlistedMasterVideosExist(): void {
  const missingSourceMasterFilenames = taskFenceAgentVideoProxyDefinitions
    .map((videoDefinition) => videoDefinition.sourceMasterFilename)
    .filter(
      (sourceMasterFilename) =>
        !existsSync(join(sourceMasterVideoDirectory, sourceMasterFilename)),
    );

  if (missingSourceMasterFilenames.length > 0) {
    throw new Error(
      [
        "The following allowlisted master videos are missing:",
        ...missingSourceMasterFilenames.map(
          (missingFilename) => `  - ${missingFilename}`,
        ),
      ].join("\n"),
    );
  }
}

async function runExternalCommand(
  executableName: string,
  commandArguments: string[],
): Promise<string> {
  const runningCommand = Bun.spawn([executableName, ...commandArguments], {
    stderr: "pipe",
    stdout: "pipe",
  });

  const [commandExitCode, standardOutput, standardError] = await Promise.all([
    runningCommand.exited,
    new Response(runningCommand.stdout).text(),
    new Response(runningCommand.stderr).text(),
  ]);

  if (commandExitCode !== 0) {
    throw new Error(
      [
        `Command failed with exit code ${commandExitCode}:`,
        `  ${executableName} ${commandArguments.join(" ")}`,
        standardError.trim(),
      ]
        .filter(Boolean)
        .join("\n"),
    );
  }

  return standardOutput.trim();
}

async function assertRequiredMediaToolsAreAvailable(): Promise<void> {
  await runExternalCommand("ffmpeg", ["-version"]);
  await runExternalCommand("ffprobe", ["-version"]);
}

function outputFileIsCurrent(
  sourceMasterVideoPath: string,
  generatedOutputPath: string,
  forceRebuildWasRequested: boolean,
): boolean {
  if (forceRebuildWasRequested || !existsSync(generatedOutputPath)) {
    return false;
  }

  return (
    statSync(generatedOutputPath).mtimeMs >=
    statSync(sourceMasterVideoPath).mtimeMs
  );
}

async function probeMediaFile(
  mediaFilePath: string,
): Promise<ProbedMediaInformation> {
  const ffprobeJsonOutput = await runExternalCommand("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration,size:stream=codec_name,codec_type,width,height,r_frame_rate",
    "-of",
    "json",
    mediaFilePath,
  ]);

  return JSON.parse(ffprobeJsonOutput) as ProbedMediaInformation;
}

async function createH264Mp4VideoProxy(
  sourceMasterVideoPath: string,
  h264Mp4ProxyPath: string,
): Promise<void> {
  await runExternalCommand("ffmpeg", [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-i",
    sourceMasterVideoPath,
    "-map",
    "0:v:0",
    "-an",
    "-map_metadata",
    "-1",
    "-vf",
    `scale=${browserVideoWidthInPixels}:${browserVideoHeightInPixels}:flags=lanczos,fps=${browserVideoFramesPerSecond},format=yuv420p`,
    "-c:v",
    "libx264",
    "-preset",
    "slow",
    "-crf",
    "28",
    "-profile:v",
    "high",
    "-level:v",
    "4.0",
    "-g",
    "48",
    "-keyint_min",
    "48",
    "-sc_threshold",
    "0",
    "-movflags",
    "+faststart",
    h264Mp4ProxyPath,
  ]);
}

async function createVp9WebmVideoProxy(
  sourceMasterVideoPath: string,
  vp9WebmProxyPath: string,
): Promise<void> {
  await runExternalCommand("ffmpeg", [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-i",
    sourceMasterVideoPath,
    "-map",
    "0:v:0",
    "-an",
    "-map_metadata",
    "-1",
    "-vf",
    `scale=${browserVideoWidthInPixels}:${browserVideoHeightInPixels}:flags=lanczos,fps=${browserVideoFramesPerSecond},format=yuv420p`,
    "-c:v",
    "libvpx-vp9",
    "-deadline",
    "good",
    "-cpu-used",
    "2",
    "-crf",
    "35",
    "-b:v",
    "0",
    "-row-mt",
    "1",
    "-threads",
    "4",
    "-tile-columns",
    "2",
    "-frame-parallel",
    "1",
    vp9WebmProxyPath,
  ]);
}

async function createRepresentativeWebpPosterImage(
  sourceMasterVideoPath: string,
  representativePosterImagePath: string,
): Promise<void> {
  const sourceMediaInformation = await probeMediaFile(sourceMasterVideoPath);
  const sourceDurationInSeconds = Number(
    sourceMediaInformation.format?.duration ?? "0",
  );
  const representativeFrameTimeInSeconds = Math.max(
    0,
    sourceDurationInSeconds * 0.5,
  );

  await runExternalCommand("ffmpeg", [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-ss",
    representativeFrameTimeInSeconds.toFixed(3),
    "-i",
    sourceMasterVideoPath,
    "-frames:v",
    "1",
    "-map_metadata",
    "-1",
    "-vf",
    `scale=${browserVideoWidthInPixels}:${browserVideoHeightInPixels}:flags=lanczos`,
    "-c:v",
    "libwebp",
    "-quality",
    "82",
    representativePosterImagePath,
  ]);
}

function buildPublicAssetUrl(absoluteAssetPath: string): string {
  const publicDirectory = join(repositoryRootDirectory, "apps", "web", "public");
  return `/${relative(publicDirectory, absoluteAssetPath).replaceAll("\\", "/")}`;
}

function createHumanReadableProxyCatalog(
  generatedCatalogEntries: Array<Record<string, unknown>>,
): string {
  const catalogRows = generatedCatalogEntries
    .map((catalogEntry) => {
      return [
        `| ${catalogEntry.sequenceNumber}`,
        `\`${catalogEntry.authoritativeStateIdentifier}\``,
        `\`${catalogEntry.sourceMasterFilename}\``,
        `\`${catalogEntry.h264Mp4ProxyFilename}\``,
        `${catalogEntry.plainLanguagePurpose} |`,
      ].join(" | ");
    })
    .join("\n");

  return `# TaskFence Ai Video Proxy Catalog

> **GENERATED FILE. DO NOT EDIT BY HAND.**<br />
> Source of truth: \`scripts/build-video-proxies.ts\`<br />
> Catalog: 31 logical states, each with MP4, WebM, and WebP poster output

This tracked folder contains browser-ready derivatives of the ignored generation
masters in \`media/videos/\`. The original master is the archival source. These
proxies are runtime presentation assets and are not protocol evidence.

The presence of a visual state does not prove that the matching protocol feature
is implemented or active. Replacement-Fence issuance, single-use approvals,
tamper presentation, and other future-facing clips may remain unused until their
authoritative runtime events exist. See the
[Agent State Video Specification](../../../../docs/AGENT_STATE_VIDEO_SPEC.md) and
[machine-readable catalog](taskfence-ai-video-proxy-catalog.json).

Each state has:

- an H.264 MP4 fallback for broad browser compatibility
- a VP9 WebM proxy for efficient modern delivery
- a WebP representative poster for loading, reduced-motion, and error fallback
- a catalog entry preserving the exact source-to-proxy relationship

The conversion script uses an explicit allowlist. Accidental source files, such
as \`Clara-1.mp4\`, are not processed.

| # | Authoritative state | Source master | H.264 proxy | Plain-language purpose |
| ---: | --- | --- | --- | --- |
${catalogRows}

## Rebuild command

\`bun run media:build-video-proxies\`

Use \`bun run media:build-video-proxies --force\` only when every proxy should
be regenerated even though its source master has not changed.

## Validation

\`bun test tests/web/agent-state-presentation.test.ts\`
`;
}

function createGeneratedTypeScriptProxyCatalog(
  generatedCatalogEntries: Array<Record<string, unknown>>,
): string {
  return `/*
 * GENERATED FILE. DO NOT EDIT BY HAND.
 *
 * Source of truth: scripts/build-video-proxies.ts
 * Rebuild command: bun run media:build-video-proxies
 *
 * The web application imports this catalog so authoritative TaskFence state
 * identifiers resolve to the exact proxy URLs produced from the allowlisted
 * source masters. Keeping this generated prevents filename drift.
 */

export const taskFenceAgentVideoProxyCatalog = ${JSON.stringify(
    generatedCatalogEntries,
    null,
    2,
  )} as const;

export type TaskFenceAgentVideoProxyCatalogEntry =
  (typeof taskFenceAgentVideoProxyCatalog)[number];

export type TaskFenceAgentVideoStateIdentifier =
  TaskFenceAgentVideoProxyCatalogEntry["authoritativeStateIdentifier"];
`;
}

async function buildAllTaskFenceVideoProxies(): Promise<void> {
  const forceRebuildWasRequested = process.argv.includes("--force");

  assertCatalogHasNoDuplicateValues();
  assertAllAllowlistedMasterVideosExist();
  await assertRequiredMediaToolsAreAvailable();
  createRequiredOutputDirectories();

  const generatedCatalogEntries: Array<Record<string, unknown>> = [];

  for (const videoDefinition of taskFenceAgentVideoProxyDefinitions) {
    const sourceMasterVideoPath = join(
      sourceMasterVideoDirectory,
      videoDefinition.sourceMasterFilename,
    );
    const h264Mp4ProxyFilename =
      `${videoDefinition.descriptiveProxyFilenameStem}-1280x720-h264-web-proxy.mp4`;
    const vp9WebmProxyFilename =
      `${videoDefinition.descriptiveProxyFilenameStem}-1280x720-vp9-web-proxy.webm`;
    const representativePosterFilename =
      `${videoDefinition.descriptiveProxyFilenameStem}-1280x720-representative-frame-web-poster.webp`;
    const h264Mp4ProxyPath = join(
      trackedMp4ProxyDirectory,
      h264Mp4ProxyFilename,
    );
    const vp9WebmProxyPath = join(
      trackedWebmProxyDirectory,
      vp9WebmProxyFilename,
    );
    const representativePosterImagePath = join(
      trackedPosterImageDirectory,
      representativePosterFilename,
    );

    console.log(
      `[${String(videoDefinition.sequenceNumber).padStart(2, "0")}/${taskFenceAgentVideoProxyDefinitions.length}] ${videoDefinition.authoritativeStateIdentifier}`,
    );

    if (
      !outputFileIsCurrent(
        sourceMasterVideoPath,
        h264Mp4ProxyPath,
        forceRebuildWasRequested,
      )
    ) {
      await createH264Mp4VideoProxy(
        sourceMasterVideoPath,
        h264Mp4ProxyPath,
      );
    }

    if (
      !outputFileIsCurrent(
        sourceMasterVideoPath,
        vp9WebmProxyPath,
        forceRebuildWasRequested,
      )
    ) {
      await createVp9WebmVideoProxy(sourceMasterVideoPath, vp9WebmProxyPath);
    }

    if (
      !outputFileIsCurrent(
        sourceMasterVideoPath,
        representativePosterImagePath,
        forceRebuildWasRequested,
      )
    ) {
      await createRepresentativeWebpPosterImage(
        sourceMasterVideoPath,
        representativePosterImagePath,
      );
    }

    const [h264Mp4Information, vp9WebmInformation] = await Promise.all([
      probeMediaFile(h264Mp4ProxyPath),
      probeMediaFile(vp9WebmProxyPath),
    ]);
    const h264Mp4SizeInBytes = statSync(h264Mp4ProxyPath).size;
    const vp9WebmSizeInBytes = statSync(vp9WebmProxyPath).size;

    if (h264Mp4SizeInBytes > preferredMaximumProxyFileSizeInBytes) {
      console.warn(
        `  Warning: ${h264Mp4ProxyFilename} is larger than the preferred 2 MiB target.`,
      );
    }

    if (vp9WebmSizeInBytes > preferredMaximumProxyFileSizeInBytes) {
      console.warn(
        `  Warning: ${vp9WebmProxyFilename} is larger than the preferred 2 MiB target.`,
      );
    }

    generatedCatalogEntries.push({
      sequenceNumber: videoDefinition.sequenceNumber,
      authoritativeStateIdentifier:
        videoDefinition.authoritativeStateIdentifier,
      plainLanguagePurpose: videoDefinition.plainLanguagePurpose,
      sourceMasterFilename: videoDefinition.sourceMasterFilename,
      h264Mp4ProxyFilename,
      h264Mp4PublicUrl: buildPublicAssetUrl(h264Mp4ProxyPath),
      h264Mp4SizeInBytes,
      h264Mp4Codec:
        h264Mp4Information.streams?.find(
          (streamInformation) => streamInformation.codec_type === "video",
        )?.codec_name ?? "unknown",
      vp9WebmProxyFilename,
      vp9WebmPublicUrl: buildPublicAssetUrl(vp9WebmProxyPath),
      vp9WebmSizeInBytes,
      vp9WebmCodec:
        vp9WebmInformation.streams?.find(
          (streamInformation) => streamInformation.codec_type === "video",
        )?.codec_name ?? "unknown",
      representativePosterFilename,
      representativePosterPublicUrl: buildPublicAssetUrl(
        representativePosterImagePath,
      ),
      representativePosterSizeInBytes: statSync(
        representativePosterImagePath,
      ).size,
      widthInPixels: browserVideoWidthInPixels,
      heightInPixels: browserVideoHeightInPixels,
      framesPerSecond: browserVideoFramesPerSecond,
      durationInSeconds: Number(
        h264Mp4Information.format?.duration ?? "0",
      ),
    });
  }

  const machineReadableCatalogPath = join(
    trackedVideoProxyRootDirectory,
    "taskfence-ai-video-proxy-catalog.json",
  );
  const humanReadableCatalogPath = join(
    trackedVideoProxyRootDirectory,
    "README.md",
  );

  writeFileSync(
    machineReadableCatalogPath,
    `${JSON.stringify(
      {
        schemaVersion: "1.0.0",
        sourceMasterDirectory: "media/videos",
        trackedProxyDirectory: "apps/web/public/video-proxies",
        videoProxyCount: generatedCatalogEntries.length,
        videoProxyProfiles: {
          h264Mp4: "H.264 High Profile, CRF 28, fast-start, no audio",
          vp9Webm: "VP9, CRF 35, no audio",
          representativePoster: "WebP quality 82, middle frame",
        },
        entries: generatedCatalogEntries,
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
  writeFileSync(
    humanReadableCatalogPath,
    createHumanReadableProxyCatalog(generatedCatalogEntries),
    "utf8",
  );
  writeFileSync(
    generatedTypeScriptVideoProxyCatalogPath,
    createGeneratedTypeScriptProxyCatalog(generatedCatalogEntries),
    "utf8",
  );

  const totalGeneratedFileSizeInBytes = generatedCatalogEntries.reduce(
    (runningTotalInBytes, catalogEntry) => {
      return (
        runningTotalInBytes +
        Number(catalogEntry.h264Mp4SizeInBytes) +
        Number(catalogEntry.vp9WebmSizeInBytes) +
        Number(catalogEntry.representativePosterSizeInBytes)
      );
    },
    0,
  );

  console.log("");
  console.log(
    `Created ${generatedCatalogEntries.length} complete proxy sets in ${relative(
      repositoryRootDirectory,
      trackedVideoProxyRootDirectory,
    )}.`,
  );
  console.log(
    `Total tracked proxy payload: ${(totalGeneratedFileSizeInBytes / 1024 / 1024).toFixed(2)} MiB.`,
  );
}

await buildAllTaskFenceVideoProxies();
