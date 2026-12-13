import type { LyricLine } from "./api/client";

export function activeLyricIndex(
  lines: LyricLine[],
  position: number,
): number {
  let active = -1;

  for (let index = 0; index < lines.length; index += 1) {
    const start = lines[index].start;
    if (start === undefined) {
      continue;
    }
    if (start <= position) {
      active = index;
    } else {
      break;
    }
  }

  return active;
}
