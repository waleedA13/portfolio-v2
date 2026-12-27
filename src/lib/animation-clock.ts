export interface AnimationClock {
  /** Calls `onFrame` before every repaint. Returns a function that stops it. */
  subscribe(onFrame: (secondsSinceLast: number) => void): () => void;
}

/** One requestAnimationFrame loop for the whole page. It sleeps when nothing is animating. */
export function createAnimationClock(): AnimationClock {
  const subscribers = new Set<(secondsSinceLast: number) => void>();
  let request = 0;
  let last = 0;

  function frame(now: number) {
    // After a hidden tab or a long pause, one normal frame is enough. Nothing should jump.
    const elapsed = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    for (const onFrame of subscribers) onFrame(elapsed);
    request = subscribers.size ? requestAnimationFrame(frame) : 0;
  }

  return {
    subscribe(onFrame) {
      subscribers.add(onFrame);
      if (!request) {
        last = 0;
        request = requestAnimationFrame(frame);
      }
      return () => subscribers.delete(onFrame);
    },
  };
}
