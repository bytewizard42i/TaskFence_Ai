import { describe, expect, test } from "bun:test";
import { taskFenceAgentVideoProxyCatalog } from "../../apps/web/lib/taskfence-agent-video-proxy-catalog.generated";
import {
  getNextLikelyTaskFenceAgentStateIdentifier,
  getTaskFenceAgentStatePresentation,
  resolveTaskFenceAgentStateIdentifierForRunEvent,
} from "../../apps/web/lib/taskfence-agent-state-presentation";

describe("TaskFence authoritative Agent Stage presentation", () => {
  test("registers one complete and uniquely named proxy set for every state", () => {
    expect(taskFenceAgentVideoProxyCatalog).toHaveLength(31);

    const registeredStateIdentifiers = new Set(
      taskFenceAgentVideoProxyCatalog.map(
        (catalogEntry) => catalogEntry.authoritativeStateIdentifier,
      ),
    );
    const registeredMp4Urls = new Set(
      taskFenceAgentVideoProxyCatalog.map(
        (catalogEntry) => catalogEntry.h264Mp4PublicUrl,
      ),
    );
    const registeredWebmUrls = new Set(
      taskFenceAgentVideoProxyCatalog.map(
        (catalogEntry) => catalogEntry.vp9WebmPublicUrl,
      ),
    );
    const registeredPosterUrls = new Set(
      taskFenceAgentVideoProxyCatalog.map(
        (catalogEntry) => catalogEntry.representativePosterPublicUrl,
      ),
    );

    expect(registeredStateIdentifiers.size).toBe(31);
    expect(registeredMp4Urls.size).toBe(31);
    expect(registeredWebmUrls.size).toBe(31);
    expect(registeredPosterUrls.size).toBe(31);

    for (const catalogEntry of taskFenceAgentVideoProxyCatalog) {
      const presentation = getTaskFenceAgentStatePresentation(
        catalogEntry.authoritativeStateIdentifier,
      );
      expect(presentation.h264Mp4PublicUrl).toStartWith(
        "/video-proxies/mp4/",
      );
      expect(presentation.vp9WebmPublicUrl).toStartWith(
        "/video-proxies/webm/",
      );
      expect(presentation.representativePosterPublicUrl).toStartWith(
        "/video-proxies/posters/",
      );
      expect(presentation.browserNarration.length).toBeGreaterThan(20);
    }
  });

  test("maps broker evidence events to presentation without parsing model prose", () => {
    expect(
      resolveTaskFenceAgentStateIdentifierForRunEvent("fence-registered"),
    ).toBe("receiving-task");
    expect(
      resolveTaskFenceAgentStateIdentifierForRunEvent(
        "agent-mission-completed",
      ),
    ).toBe("proposing-action");
    expect(
      resolveTaskFenceAgentStateIdentifierForRunEvent("capacity-reserved"),
    ).toBe("authority-reserved");
    expect(
      resolveTaskFenceAgentStateIdentifierForRunEvent(
        "protection-plan-denied",
      ),
    ).toBe("overambitious-action-contained");
    expect(
      resolveTaskFenceAgentStateIdentifierForRunEvent("provider-executed"),
    ).toBe("provider-executed");
    expect(
      resolveTaskFenceAgentStateIdentifierForRunEvent("output-gated"),
    ).toBe("provider-output-gated");
    expect(
      resolveTaskFenceAgentStateIdentifierForRunEvent("reservation-settled"),
    ).toBe("authority-settled");
    expect(
      resolveTaskFenceAgentStateIdentifierForRunEvent(
        "receipt-signed-and-verified",
      ),
    ).toBe("proof-receipt-presented");
  });

  test("binds one unique plain-English narration to each one-action video", () => {
    const registeredNarrations = taskFenceAgentVideoProxyCatalog.map(
      (catalogEntry) =>
        getTaskFenceAgentStatePresentation(
          catalogEntry.authoritativeStateIdentifier,
        ).browserNarration,
    );

    expect(registeredNarrations).toHaveLength(31);
    expect(new Set(registeredNarrations).size).toBe(31);
  });

  test("uses the concise approved welcome narration", () => {
    expect(getTaskFenceAgentStatePresentation("welcome").browserNarration).toBe(
      "Welcome to Task Fence Ai. Please begin by choosing a task.",
    );
  });

  test("prefetches only the next likely primary-story state", () => {
    expect(getNextLikelyTaskFenceAgentStateIdentifier("welcome")).toBe(
      "idle",
    );
    expect(
      getNextLikelyTaskFenceAgentStateIdentifier(
        "overambitious-action-proposed",
      ),
    ).toBe("overambitious-action-contained");
    expect(
      getNextLikelyTaskFenceAgentStateIdentifier(
        "overambitious-action-contained",
      ),
    ).toBe("awaiting-reconsideration-decision");
    expect(
      getNextLikelyTaskFenceAgentStateIdentifier("authority-settled"),
    ).toBe("proof-receipt-presented");
    expect(
      getNextLikelyTaskFenceAgentStateIdentifier("proof-receipt-presented"),
    ).toBeNull();
  });
});
