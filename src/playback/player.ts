import TrackPlayer, { PlayerCommand } from "@rntp/player";

import {
  getStreamUrl,
  type Album,
  type ServerCredentials,
  type Track,
} from "../api/client";

let isSetup = false;

export function setupPlayback(): void {
  if (isSetup) {
    return;
  }

  TrackPlayer.setupPlayer({ contentType: "music" });
  TrackPlayer.setCommands({
    capabilities: [
      PlayerCommand.PlayPause,
      PlayerCommand.Next,
      PlayerCommand.Previous,
    ],
  });
  isSetup = true;
}

export async function playAlbum(
  credentials: ServerCredentials,
  album: Album,
  tracks: Track[],
  startIndex: number,
): Promise<void> {
  const mediaItems = await Promise.all(
    tracks.map(async (track) => ({
      mediaId: track.id,
      url: await getStreamUrl(credentials, track.id),
      title: track.title,
      artist: track.artist ?? album.artist,
      albumTitle: album.name,
      duration: track.duration,
      mimeType: track.contentType,
    })),
  );

  TrackPlayer.setMediaItems(mediaItems, startIndex);
  TrackPlayer.play();
}
