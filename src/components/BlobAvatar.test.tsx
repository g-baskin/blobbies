import { act, render, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BlobAvatar, type BlobMood, MOMENT_MS, moodFor } from "@/components/BlobAvatar";
import type { Agent } from "@/data/agents";
import { useBlobMoments } from "@/lib/useBlobMoments";

describe("BlobAvatar", () => {
  it("draws a Blob whose tone and shape this build has never heard of", () => {
    // The roster is JSON on disk the user is told they may look at, and a
    // newer build can write a tone this one does not know. Falling back to the
    // default look is right; taking the window down over decoration is not.
    const odd = { tone: "sand", shape: "obelisk" } as unknown as Agent;
    expect(() => render(<BlobAvatar tone={odd.tone} shape={odd.shape} />)).not.toThrow();
  });

  it("still draws the tone it was asked for", () => {
    const { container } = render(<BlobAvatar tone="purple" shape="sphere" />);
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("names its mood in a class the stylesheet animates", () => {
    const { container } = render(<BlobAvatar tone="blue" shape="egg" variant="working" />);
    expect(container.querySelector("svg")).toHaveClass("blob-avatar", "blob-avatar-working");
  });

  it("reads a mood it does not know as idle", () => {
    const odd = "dancing" as BlobMood;
    const { container } = render(<BlobAvatar tone="blue" variant={odd} />);
    expect(container.querySelector("svg")?.getAttribute("class")).toBe("blob-avatar");
  });

  it("gives a mouthless face a mouth only while it talks", () => {
    // The sphere is drawn without a mouth; talking needs one to move.
    const quiet = render(<BlobAvatar tone="blue" shape="sphere" />);
    expect(quiet.container.querySelector(".blob-mouth")).toBeNull();
    const talking = render(<BlobAvatar tone="blue" shape="sphere" variant="talking" />);
    expect(talking.container.querySelector(".blob-mouth")).not.toBeNull();
  });

  it("times a moment by MOMENT_MS, so the stylesheet and the host agree", () => {
    const { container } = render(<BlobAvatar tone="blue" variant="celebrate" />);
    expect(container.querySelector("svg")?.style.getPropertyValue("--moment-ms")).toBe(
      `${MOMENT_MS.celebrate}ms`,
    );
  });
});

describe("moodFor", () => {
  it("shows tool work as working and writing as talking", () => {
    expect(moodFor({ busy: true, activity: "searching" })).toBe("working");
    expect(moodFor({ busy: true, activity: "writing" })).toBe("talking");
    expect(moodFor({ busy: true })).toBe("thinking");
    expect(moodFor({})).toBe("idle");
  });

  it("puts waiting on the user above the tool call it is blocking", () => {
    // An app approval waits inside a running app tool: the Blob is not
    // working, it is waiting for you.
    expect(moodFor({ busy: true, activity: "working", waiting: true })).toBe("waiting");
  });

  it("lets a moment play over everything else", () => {
    expect(moodFor({ moment: "celebrate", waiting: true, busy: true })).toBe("celebrate");
  });
});

describe("useBlobMoments", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("plays a moment for exactly its length, then clears it", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useBlobMoments());
    act(() => result.current.play("b1", "wave"));
    expect(result.current.moments).toEqual({ b1: "wave" });
    act(() => vi.advanceTimersByTime(MOMENT_MS.wave - 1));
    expect(result.current.moments).toEqual({ b1: "wave" });
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.moments).toEqual({});
  });

  it("replaces an earlier moment for the same Blob, timer included", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useBlobMoments());
    act(() => result.current.play("b1", "wave"));
    act(() => vi.advanceTimersByTime(MOMENT_MS.wave - 100));
    act(() => result.current.play("b1", "celebrate"));
    // The wave's timer must not cut the celebration short.
    act(() => vi.advanceTimersByTime(200));
    expect(result.current.moments).toEqual({ b1: "celebrate" });
    act(() => vi.advanceTimersByTime(MOMENT_MS.celebrate));
    expect(result.current.moments).toEqual({});
  });
});
