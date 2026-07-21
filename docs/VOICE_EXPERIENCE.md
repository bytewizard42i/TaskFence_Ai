# TaskFence Ai Voice Experience

> Status: browser narration implemented; conversational microphone input deferred.
>
> Last verified: 2026-07-20.
>
> Current cross-document status: [TaskFence documentation index](README.md).

## Hackathon decision

TaskFence uses reliable GUI input and optional voice output for the hackathon.
The user configures exact authority through visible fields, while the agent and
TaskFence may narrate verified events. Microphone input is deferred because it
adds permission prompts, transcription ambiguity, background-noise failures,
and another sensitive-data boundary without improving the core enforcement
proof.

## Implemented browser voice

The first implementation adapts the proven AgenticDID pattern from
`frontend/web/src/hooks/useSpeech.ts`:

- speech starts enabled for a first-time visitor and always offers a visible
  `Ai Voice` mute control;
- the implementation prefers an `en-GB` woman-presenting system voice when one
  is available, but the public interface and product documentation call this
  `Ai Voice`, not “British voice”;
- task cards and boundary controls speak only after a short hover delay;
- leaving a field cancels its pending narration;
- browsers that block automatic speech require the user to activate the welcome
  presentation before narration begins;
- run events are narrated from the same typed presentation state used by the
  Agent Stage, and event progression waits for presentation completion;
- the broker retains the real OpenAI agent's returned summary as agent
  evidence, while public narration uses reviewed, state-bound explanatory copy
  rather than speaking arbitrary model prose;
- no microphone audio or transcript is captured;
- no audio, prompt, secret, or browsing history is sent to a speech provider.

Truth label: **Ai browser narration generated locally by the browser; agent
content may be real or fixture-backed according to the run evidence.** Browser
voice availability, accent, gender presentation, and exact timbre vary by
operating system and browser. The selected system voice is a presentation
choice, not protocol evidence.

The public observer narrates events after it receives the completed broker
response. This produces an understandable post-run projection; it is not a
claim that speech was streamed concurrently with each provider operation.

## Future conversational voice

A future RealDeal voice adapter can use OpenAI's live audio API:

1. The TaskFence broker creates a short-lived ephemeral client secret.
2. The browser opens a `RealtimeSession` over WebRTC.
3. Audio turns remain in the session layer.
4. The voice agent receives proposal-only tools.
5. Every consequential action still crosses the existing TaskFence broker,
   policy evaluator, reservation ledger, provider adapter, and output gate.
6. The Realtime session never receives Stripe, brokerage, travel, banking, or
   receipt-signing credentials.

Official OpenAI architecture:

- [Voice agents](https://developers.openai.com/api/docs/guides/voice-agents#build-a-speech-to-speech-voice-agent)
- [Realtime and audio](https://developers.openai.com/api/docs/guides/realtime)
- [Realtime WebRTC](https://developers.openai.com/api/docs/guides/realtime-webrtc)

The microphone path is compelling only after its privacy, transcription, and
authorization boundaries receive their own design review. Voice input must
never bypass the GUI's explicit Fence review and activation step.
