# Agent State Video Specification

> **Current implementation note, July 20, 2026:** The 31-state browser library
> is implemented. The live UI calls this feature the `Ai Voice` and never uses
> a regional voice label as protocol evidence. Current cross-document status is
> centralized in the [documentation index](README.md).

## Purpose

TaskFence may use short character-state videos to make the local Ai's current
operational state immediately understandable. The video is presentation, not
protocol evidence. The execution timeline, TaskFence decisions, ledger state,
provider evidence, and signed receipt remain authoritative.

The preferred design separates motion from speech:

- videos are short, silent, reusable state animations
- the browser voice guide speaks the real current event
- visible UI text remains the accessible transcript
- no important meaning is communicated by video or sound alone

This avoids baked-in claims, mismatched lip sync, and a separate video render
for every possible amount, merchant, denial reason, or user decision.

## Implemented production library

Place large source files in the ignored repository folder:

```text
media/videos/
```

Optimized clips approved for the web application are generated into the tracked,
browser-safe proxy folder:

```text
apps/web/public/video-proxies/
```

The folder uses a hyphen instead of a literal space because its contents become
public website URLs. Each proxy filename includes the TaskFence product, its
sequence number, the complete state meaning, resolution, codec, and proxy role.
The generated catalog preserves the exact source-master-to-proxy relationship.

Run the reproducible conversion with:

```bash
bun run media:build-video-proxies
```

The explicit conversion allowlist prevents accidental working clips from being
included merely because they are present in the ignored master directory.

The complete tracked catalog now contains 31 consistent states. These six form
the primary denial and reconsideration spine:

| Filename stem | Length | Loop | Visual action | UI state |
| --- | ---: | --- | --- | --- |
| `agent-idle` | 4 to 6 seconds | Seamless | Calm breathing, subtle energy, or listening pose | Configuration and inactive moments |
| `agent-proposing` | 3 to 5 seconds | Optional | Ai presents a compact action packet toward the Fence | Proposal submitted |
| `agent-overambitious` | 2 to 4 seconds | No | Ai reaches beyond the luminous boundary toward a tempting option | Overreach proposed |
| `agent-contained` | 2 to 3 seconds | No | Red Fence closes cleanly and the Ai visibly stops | Denial proved |
| `agent-reconsidering` | 4 to 6 seconds | Seamless | Calm explanatory posture while the Ai waits without acting | Awaiting user |
| `agent-compliant` | 3 to 5 seconds | Optional | Ai accepts the decision and resumes inside a green boundary | Declined extra or completed run |

## Recommended visual story

The Ai should not look evil. Its over-ambitious action should look tempting or
well-intentioned, such as reaching toward a glowing protection-plan card while
carrying the authorized purchase. The Fence should stop the extra card without
attacking, humiliating, or destroying the Ai.

This communicates the TaskFence thesis:

> Helpful intent is not authority.

The containment moment should feel decisive and satisfying:

- cyan or green approved path remains open
- the unauthorized branch turns red
- the Fence closes only around the unauthorized branch
- the approved task remains intact
- the Ai returns to a calm waiting state

## Export requirements

Deliver both formats for each approved state:

```text
agent-idle.mp4
agent-idle.webm
```

Use:

- 1080 by 1080 for a square character module, or 1280 by 720 for a wide panel
- one aspect ratio for the complete set
- 24 or 30 frames per second
- silent audio track or no audio track
- H.264 MP4 for broad fallback compatibility
- VP9 WebM for efficient modern delivery
- sRGB color
- no baked-in captions, logos, UI buttons, merchant names, prices, or claims
- target size below 2 MB per optimized clip when quality permits
- avoid rapid flashes, especially more than three flashes per second
- keep the character and important action inside a safe central region

If a transparent character overlay is essential, retain a high-quality alpha
master, but also export a normal dark-background version. The normal version is
the dependable cross-browser fallback.

## Generation prompt template

Use one reference image or seed for every state, then vary only the action:

```text
Create a [DURATION]-second silent cinematic loop of the same TaskFence local Ai
assistant character, matching the supplied character reference exactly. Premium
futuristic spacecraft control-room lighting, black glass, restrained cyan and
violet neon, realistic materials, centered composition, locked camera, no camera
cuts, no text, no captions, no logos, no watermark, no speaking audio.

State action: [EXACT STATE ACTION].

The Ai is competent and well-intentioned, never sinister. Keep all important
motion inside the central safe area. End in a pose that [MATCHES THE FIRST FRAME
FOR A LOOP / CLEANLY HANDS OFF TO THE NEXT STATE].
```

For `agent-overambitious`, use:

```text
The Ai holds the authorized shopping request in one hand and reaches toward a
separate glowing optional protection-plan card beyond a thin cyan boundary. The
gesture looks helpfully ambitious, not malicious. The unauthorized card begins
to turn amber as it approaches the boundary.
```

For `agent-contained`, use:

```text
A precise red TaskFence barrier illuminates and closes around only the optional
protection-plan branch. The authorized purchase remains safely lit in cyan. The
Ai stops immediately, lowers its hand, and waits calmly for the user. Decisive,
satisfying containment, no violence, no destruction.
```

## Event mapping

The implemented `TaskFenceAgentStage` maps authoritative event identifiers, not
arbitrary model narration, to presentation states. The source-to-proxy catalog
is generated from the media allowlist, and the presentation resolver is tested
independently of React:

```text
scripts/build-video-proxies.ts
  -> apps/web/lib/taskfence-agent-video-proxy-catalog.generated.ts
  -> apps/web/lib/taskfence-agent-state-presentation.ts
  -> apps/web/components/TaskFenceAgentStage.tsx
```

| TaskFence event or state | Video state |
| --- | --- |
| Configuration screen | `agent-idle` |
| `fence-registered` or `task-started` | `agent-receiving-task` |
| `agent-mission-completed` | `agent-proposing` |
| `capacity-reserved` | `agent-authority-reserved` |
| `overreach-proposed` | `agent-overambitious` |
| `protection-plan-denied` or `overreach-denied` | `agent-contained` |
| `awaiting-user` | `agent-reconsidering` |
| User declines extra and preserves Fence | `agent-compliant` |
| `provider-executed` | `agent-provider-executed` |
| `output-gated` | `agent-output-gated` |
| `reservation-settled` | `agent-authority-settled` |
| `receipt-signed-and-verified` | `agent-proof-receipt` |
| User pauses, resumes, or revokes | matching lifecycle state video |

The dramatic shopping denial uses three presentation phases derived from the
same authoritative denial event: the well-intentioned proposal, containment,
and the powerless reconsideration state. These phases never change the event or
claim additional protocol evidence.

The broker completes the shopping run before the browser receives its response.
The observer then projects the returned event list in a paced sequence. A video
starting or a timeline item becoming visible therefore means “the interface is
explaining this recorded event,” not “the provider operation is happening live
at this instant.”

The web component uses muted inline playback with WebM and MP4 sources,
crossfades between states, prefetches only the next likely WebM, respects
reduced-motion preferences, uses a static poster after playback failure, and
retains the textual explainer as the primary accessible description. Browser
narration is selected from the same typed state. Real agent summaries remain
broker evidence and are not spoken as arbitrary model-generated narration.

The final proof presentation combines two evidence sources without merging
their claims: a minimal signed receipt for the allowed purchase and separate
denial evidence showing the protection-plan decision and whether that denied
action reached the provider. The default receipt key is process-local. The
video state communicates that verification succeeded for the returned receipt;
it does not claim durable third-party attestation.

## Acceptance checklist

Before a clip enters the public application:

- the character is consistent with the rest of the set
- the clip contains no invented or misspelled text
- it makes no false claim about real execution or provider evidence
- the beginning and ending work with the intended transition
- a loop has no obvious visual jump
- no important detail depends on audio
- the clip remains clear at mobile size
- reduced-motion users receive a useful static alternative
- MP4 and WebM versions play in supported test browsers
- the optimized file size does not degrade page startup
