/** How far someone scrolls one way before it counts, so a shaky thumb changes nothing. */
const TURN_PIXELS = 24;
/** Near the top of the page the signs are always there. */
const TOP_PIXELS = 80;

/**
 * Decides when the signs at the top of a phone screen (the name and the switches) get out of the way:
 * scrolling down hides them, scrolling up brings them back. Call it with each new scroll position.
 */
export function createTopSigns(onChange: (away: boolean) => void) {
  let away = false;
  /** The furthest point reached in the current direction. */
  let edge = 0;

  return (y: number) => {
    edge = away ? Math.max(edge, y) : Math.min(edge, y);
    const next = y > TOP_PIXELS && y > (away ? edge - TURN_PIXELS : edge + TURN_PIXELS);
    if (next === away) return;
    away = next;
    edge = y;
    onChange(away);
  };
}
