import { useEffect, useRef, useState } from "react";
import { type BlobMoment, MOMENT_MS } from "@/components/BlobAvatar";

/**
 * One-shot avatar moments (a wave hello, a celebration), keyed by Blob id.
 *
 * `play` shows a moment for exactly as long as its animation runs and then
 * clears it, so the avatar falls back to whatever the Blob is really doing.
 * Playing again for the same Blob replaces the earlier moment and its timer.
 */
export function useBlobMoments(): {
  moments: Readonly<Record<string, BlobMoment>>;
  play: (blobId: string, moment: BlobMoment) => void;
} {
  const [moments, setMoments] = useState<Record<string, BlobMoment>>({});
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending.values()) {
        clearTimeout(timer);
      }
      pending.clear();
    };
  }, []);

  // A ref, not useCallback: callers hold it across renders (a turn's settle
  // runs long after the render that started it) and it never goes stale.
  const play = useRef((blobId: string, moment: BlobMoment) => {
    const previous = timers.current.get(blobId);
    if (previous !== undefined) {
      clearTimeout(previous);
    }
    setMoments((current) => ({ ...current, [blobId]: moment }));
    timers.current.set(
      blobId,
      setTimeout(() => {
        timers.current.delete(blobId);
        setMoments((current) => {
          const { [blobId]: _done, ...rest } = current;
          return rest;
        });
      }, MOMENT_MS[moment]),
    );
  }).current;

  return { moments, play };
}
