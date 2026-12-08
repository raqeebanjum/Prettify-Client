export type PlaybackQuality = "original" | "high" | "medium" | "low";

export type QualityOption = {
  value: PlaybackQuality;
  label: string;
  bitrate: number;
  description: string;
};

export const QUALITY_OPTIONS: QualityOption[] = [
  {
    value: "original",
    label: "Original",
    bitrate: 0,
    description: "Stream the file exactly as stored.",
  },
  {
    value: "high",
    label: "High · 256 kbps",
    bitrate: 256,
    description: "Smaller than lossless, hard to tell apart.",
  },
  {
    value: "medium",
    label: "Medium · 160 kbps",
    bitrate: 160,
    description: "A good balance for phone speakers.",
  },
  {
    value: "low",
    label: "Low · 96 kbps",
    bitrate: 96,
    description: "Saves data on slow connections.",
  },
];

export function bitrateFor(quality: PlaybackQuality): number {
  return QUALITY_OPTIONS.find((option) => option.value === quality)?.bitrate ?? 0;
}

export function isPlaybackQuality(value: unknown): value is PlaybackQuality {
  return QUALITY_OPTIONS.some((option) => option.value === value);
}
