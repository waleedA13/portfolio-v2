export interface Span {
  /** Months since January of year 0. `end` is the month after the last one. */
  start: number;
  end: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Reads dates the way they are written on the page: "Aug – Sep 2026", "Jan 2023 – May 2025" or "Aug 2026 – now". */
export function parseSpan(text: string, now: Date): Span {
  const [from, to] = text.split('–').map((part) => part.trim());
  const thisMonth = now.getFullYear() * 12 + now.getMonth();
  const read = (part: string, otherYear?: string) => {
    if (part === 'now') return thisMonth;
    const [month, year = otherYear] = part.split(' ');
    const index = MONTHS.indexOf(month);
    if (index < 0 || !year) throw new Error(`Can't read the date "${text}"`);
    return Number(year) * 12 + index;
  };
  return { start: read(from, to.split(' ')[1]), end: read(to) + 1 };
}

/** Puts spans that overlap in different lanes. Returns each span's lane, counted from 0. */
export function assignLanes(spans: Span[]): number[] {
  const lanes: Span[][] = [];
  return spans.map((span) => {
    let lane = lanes.findIndex((taken) => taken.every((other) => span.end <= other.start || span.start >= other.end));
    if (lane < 0) lane = lanes.push([]) - 1;
    lanes[lane].push(span);
    return lane;
  });
}
