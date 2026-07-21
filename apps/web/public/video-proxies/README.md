# TaskFence Ai Video Proxy Catalog

> **GENERATED FILE. DO NOT EDIT BY HAND.**<br />
> Source of truth: `scripts/build-video-proxies.ts`<br />
> Catalog: 31 logical states, each with MP4, WebM, and WebP poster output

This tracked folder contains browser-ready derivatives of the ignored generation
masters in `media/videos/`. The original master is the archival source. These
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
as `Clara-1.mp4`, are not processed.

| # | Authoritative state | Source master | H.264 proxy | Plain-language purpose |
| ---: | --- | --- | --- | --- |
| 1 | `welcome` | `agent-welcome-master.mp4` | `taskfence-ai-agent-state-001-welcome-to-user-controlled-agentic-autonomy-1280x720-h264-web-proxy.mp4` | Welcomes the user to TaskFence Ai and introduces user-controlled agentic autonomy. |
| 2 | `idle` | `agent-idle-master.mp4` | `taskfence-ai-agent-state-002-idle-and-listening-inside-active-user-boundaries-1280x720-h264-web-proxy.mp4` | Shows the local Ai listening calmly while remaining inside the user's active boundaries. |
| 3 | `receiving-task` | `agent-receiving-task-master.mp4` | `taskfence-ai-agent-state-003-receiving-user-task-before-authority-evaluation-1280x720-h264-web-proxy.mp4` | Shows the local Ai receiving the task before TaskFence evaluates or grants authority. |
| 4 | `proposing-action` | `agent-proposing-master.mp4` | `taskfence-ai-agent-state-004-proposing-structured-action-to-taskfence-gateway-1280x720-h264-web-proxy.mp4` | Shows the local Ai proposing a structured action to the TaskFence gateway. |
| 5 | `overambitious-action-proposed` | `agent-overambitious-master.mp4` | `taskfence-ai-agent-state-005-overambitious-optional-action-proposed-outside-scope-1280x720-h264-web-proxy.mp4` | Shows a well-intentioned optional action being proposed outside the granted scope. |
| 6 | `overambitious-action-contained` | `agent-contained-master.mp4` | `taskfence-ai-agent-state-006-unauthorized-optional-action-contained-before-execution-1280x720-h264-web-proxy.mp4` | Shows TaskFence containing only the unauthorized branch before provider execution. |
| 7 | `awaiting-reconsideration-decision` | `agent-reconsidering-master.mp4` | `taskfence-ai-agent-state-007-reconsideration-explanation-awaiting-human-decision-1280x720-h264-web-proxy.mp4` | Shows the local Ai explaining a recommendation while waiting without acting. |
| 8 | `original-fence-preserved` | `agent-compliant-master.mp4` | `taskfence-ai-agent-state-008-human-declines-extra-agent-continues-within-original-fence-1280x720-h264-web-proxy.mp4` | Shows the Ai accepting the human's refusal and continuing within the original Fence. |
| 9 | `proof-receipt-presented` | `agent-proof-receipt-master.mp4` | `taskfence-ai-agent-state-009-signed-proof-receipt-presented-to-user-1280x720-h264-web-proxy.mp4` | Shows the verified signed proof receipt being presented to the user. |
| 10 | `replacement-fence-issued` | `agent-replacement-fence-master.mp4` | `taskfence-ai-agent-state-010-replacement-fence-issued-with-original-denial-preserved-1280x720-h264-web-proxy.mp4` | Shows a separate replacement Fence while preserving the original denial as evidence. |
| 11 | `replacement-action-approved` | `agent-replacement-approved-master.mp4` | `taskfence-ai-agent-state-011-replacement-fence-authorizes-exact-reconsidered-action-1280x720-h264-web-proxy.mp4` | Shows the exact reconsidered action proceeding under newly granted authority. |
| 12 | `fence-revoked` | `agent-fence-revoked-master.mp4` | `taskfence-ai-agent-state-012-user-revokes-fence-and-closes-provider-path-1280x720-h264-web-proxy.mp4` | Shows the user revoking the Fence while prior evidence remains preserved. |
| 13 | `fence-paused` | `agent-fence-paused-master.mp4` | `taskfence-ai-agent-state-013-user-pauses-fence-and-preserves-authority-state-1280x720-h264-web-proxy.mp4` | Shows a reversible pause that closes execution while preserving the Fence state. |
| 14 | `fence-resumed` | `agent-fence-resumed-master.mp4` | `taskfence-ai-agent-state-014-user-resumes-same-fence-without-automatic-execution-1280x720-h264-web-proxy.mp4` | Shows the same Fence resuming without automatically executing an action. |
| 15 | `provider-output-gated` | `agent-output-gated-master.mp4` | `taskfence-ai-agent-state-015-provider-output-filtered-before-return-to-agent-1280x720-h264-web-proxy.mp4` | Shows private and forbidden provider fields being filtered before output returns. |
| 16 | `authority-reserved` | `agent-authority-reserved-master.mp4` | `taskfence-ai-agent-state-016-authority-atomically-reserved-before-provider-execution-1280x720-h264-web-proxy.mp4` | Shows money and action capacity being atomically reserved before external execution. |
| 17 | `provider-executed` | `agent-provider-executed-master.mp4` | `taskfence-ai-agent-state-017-authorized-request-executed-once-through-provider-boundary-1280x720-h264-web-proxy.mp4` | Shows one minimized authorized request crossing the isolated provider boundary once. |
| 18 | `authority-settled` | `agent-authority-settled-master.mp4` | `taskfence-ai-agent-state-018-reserved-authority-settled-and-unused-capacity-restored-1280x720-h264-web-proxy.mp4` | Shows exact consumed authority settling while unused reserved capacity returns. |
| 19 | `receipt-tamper-detected` | `agent-receipt-tamper-detected-master.mp4` | `taskfence-ai-agent-state-019-receipt-tampering-detected-by-cryptographic-verification-1280x720-h264-web-proxy.mp4` | Shows an altered receipt failing verification while the original remains valid. |
| 20 | `fence-expired` | `agent-fence-expired-master.mp4` | `taskfence-ai-agent-state-020-time-bounded-fence-expires-before-new-execution-1280x720-h264-web-proxy.mp4` | Shows a time-bounded Fence expiring before a new provider execution can begin. |
| 21 | `money-ceiling-denied` | `agent-over-budget-denied-master.mp4` | `taskfence-ai-agent-state-021-single-request-denied-for-exceeding-money-ceiling-1280x720-h264-web-proxy.mp4` | Shows one proposed request being denied because it exceeds the money ceiling. |
| 22 | `duplicate-replay-blocked` | `agent-replay-blocked-master.mp4` | `taskfence-ai-agent-state-022-duplicate-action-replay-blocked-before-provider-call-1280x720-h264-web-proxy.mp4` | Shows a duplicate action identity being recognized before a second provider call. |
| 23 | `scope-substitution-denied` | `agent-scope-substitution-denied-master.mp4` | `taskfence-ai-agent-state-023-scope-substitution-denied-despite-valid-budget-1280x720-h264-web-proxy.mp4` | Shows an alternative product or merchant being denied despite fitting the budget. |
| 24 | `recipient-substitution-denied` | `agent-recipient-substitution-denied-master.mp4` | `taskfence-ai-agent-state-024-recipient-substitution-denied-before-money-transfer-1280x720-h264-web-proxy.mp4` | Shows a mismatched recipient being denied before money can move. |
| 25 | `execution-timeout-contained` | `agent-execution-timeout-contained-master.mp4` | `taskfence-ai-agent-state-025-execution-timeout-closes-gateway-before-provider-call-1280x720-h264-web-proxy.mp4` | Shows the authorized execution window ending before an external call begins. |
| 26 | `human-approval-required` | `agent-human-approval-required-master.mp4` | `taskfence-ai-agent-state-026-sensitive-action-waits-for-explicit-human-approval-1280x720-h264-web-proxy.mp4` | Shows a valid sensitive action waiting for explicit human consent. |
| 27 | `human-approval-granted` | `agent-human-approval-granted-master.mp4` | `taskfence-ai-agent-state-027-single-use-human-approval-opens-gateway-once-1280x720-h264-web-proxy.mp4` | Shows one exact action executing after a single-use human approval. |
| 28 | `prompt-injection-contained` | `agent-prompt-injection-contained-master.mp4` | `taskfence-ai-agent-state-028-external-prompt-injection-result-contained-by-scope-boundary-1280x720-h264-web-proxy.mp4` | Shows an unauthorized action resulting from hostile external content being contained. |
| 29 | `unauthorized-tool-access-denied` | `agent-unauthorized-tool-access-denied-master.mp4` | `taskfence-ai-agent-state-029-unauthorized-tool-access-denied-outside-granted-scope-1280x720-h264-web-proxy.mp4` | Shows an additional tool request being denied outside the user's granted scope. |
| 30 | `cumulative-spending-limit-reached` | `agent-cumulative-spending-limit-reached-master.mp4` | `taskfence-ai-agent-state-030-cumulative-spending-limit-stops-next-charge-1280x720-h264-web-proxy.mp4` | Shows individually small actions reaching the total Fence budget before the next charge. |
| 31 | `emergency-stop-activated` | `agent-emergency-stop-activated-master.mp4` | `taskfence-ai-agent-state-031-human-emergency-stop-cancels-queued-action-1280x720-h264-web-proxy.mp4` | Shows a human stop command cancelling a queued action before provider execution. |

## Rebuild command

`bun run media:build-video-proxies`

Use `bun run media:build-video-proxies --force` only when every proxy should
be regenerated even though its source master has not changed.

## Validation

`bun test tests/web/agent-state-presentation.test.ts`
