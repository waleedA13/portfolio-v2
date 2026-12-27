export interface SpriteRow {
  row: number;
  frames: number;
}

export interface CatDefinition {
  name: string;
  sheet: { src: string; columns: number; rows: number };
  /** How far one full walk cycle carries the cat, as a share of its width. Too much and the paws slide. */
  strideInWidths: number;
  walkFramesPerSecond: number;
  /** Each side has its own rows, because real cats aren't mirror images. */
  walk: { left: SpriteRow; right: SpriteRow };
  sit: { left: SpriteRow; right: SpriteRow };
  /** Columns in the sitting rows. */
  faces: { calm: number; blink: number; meow: number; tail: number };
  /** Things this cat says when clicked. */
  lines: string[];
}

/** The CSS background position that shows one cell of the sheet. */
export function cellPosition(sheet: CatDefinition['sheet'], row: number, column: number): string {
  const share = (index: number, count: number) => (count > 1 ? (index / (count - 1)) * 100 : 0);
  return `${share(column, sheet.columns)}% ${share(row, sheet.rows)}%`;
}
