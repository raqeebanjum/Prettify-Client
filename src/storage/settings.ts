import * as SecureStore from "expo-secure-store";

import {
  isPlaybackQuality,
  type PlaybackQuality,
} from "../quality";

const QUALITY_KEY = "playback-quality";

export async function savePlaybackQuality(
  quality: PlaybackQuality,
): Promise<void> {
  await SecureStore.setItemAsync(QUALITY_KEY, quality);
}

export async function loadPlaybackQuality(): Promise<PlaybackQuality> {
  try {
    const saved = await SecureStore.getItemAsync(QUALITY_KEY);
    return isPlaybackQuality(saved) ? saved : "original";
  } catch {
    return "original";
  }
}
