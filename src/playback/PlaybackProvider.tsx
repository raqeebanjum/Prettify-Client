import {
  setAudioModeAsync,
  useAudioPlaylist,
  useAudioPlaylistStatus,
} from "expo-audio";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Alert } from "react-native";

import {
  getCoverArtUrls,
  getStreamUrls,
  scrobble,
  type ServerCredentials,
  type Track,
} from "../api/client";
import { bitrateFor } from "../quality";
import { loadPlaybackQuality } from "../storage/settings";

type PlaybackContextValue = {
  contextName: string;
  currentArtworkUrl?: string;
  currentTrack: Track | null;
  duration: number;
  hasNext: boolean;
  hasPrevious: boolean;
  isLoading: boolean;
  isPlaying: boolean;
  playTracks: (
    tracks: Track[],
    startIndex: number,
    contextName: string,
  ) => Promise<void>;
  next: () => void;
  previous: () => void;
  position: number;
  resume: () => void;
  seekTo: (seconds: number) => void;
  togglePlayPause: () => void;
};

const PlaybackContext = createContext<PlaybackContextValue | null>(null);

type Props = {
  children: ReactNode;
  credentials: ServerCredentials;
};

export function PlaybackProvider({ children, credentials }: Props) {
  // Keep lyric highlighting and the seek bar responsive; the default is 500 ms.
  const playlist = useAudioPlaylist({ updateInterval: 250 });
  const playback = useAudioPlaylistStatus(playlist);
  const [queue, setQueue] = useState<Track[]>([]);
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});
  const [contextName, setContextName] = useState("All Tracks");
  const [isLoading, setIsLoading] = useState(false);
  const playRequest = useRef(0);
  const scrobbledPlay = useRef<string | null>(null);
  const armedPlay = useRef<string | null>(null);

  const currentTrack = queue[playback.currentIndex] ?? null;
  const hasNext = playback.currentIndex < queue.length - 1;
  const hasPrevious = playback.currentIndex > 0;
  const currentArtworkUrl = currentTrack?.coverArt
    ? coverUrls[currentTrack.coverArt]
    : undefined;

  useEffect(() => {
    if (!currentTrack) {
      return;
    }

    playlist.updateLockScreenMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist,
      albumTitle: currentTrack.album,
      artworkUrl: currentArtworkUrl,
    });
  }, [currentArtworkUrl, currentTrack, playlist]);

  useEffect(() => {
    if (!currentTrack || playback.duration <= 0) {
      return;
    }

    const playKey =
      `${credentials.serverUrl}:${playback.currentIndex}:${currentTrack.id}`;
    if (scrobbledPlay.current === playKey) {
      return;
    }

    // Wait for the new track to report a near-zero position so stale
    // status from the previous track cannot count as a play.
    if (armedPlay.current !== playKey) {
      if (playback.currentTime > 5) {
        return;
      }
      armedPlay.current = playKey;
    }

    const threshold = Math.min(playback.duration / 2, 4 * 60);
    if (playback.currentTime < threshold) {
      return;
    }

    scrobbledPlay.current = playKey;
    void scrobble(credentials, currentTrack.id).catch(() => {
      // Scrobbling is best effort; playback should continue if it fails.
    });
  }, [
    credentials,
    currentTrack,
    playback.currentIndex,
    playback.currentTime,
    playback.duration,
  ]);

  async function playTracks(
    tracks: Track[],
    startIndex: number,
    nextContextName: string,
  ) {
    if (tracks.length === 0 || !tracks[startIndex]) {
      return;
    }

    const request = ++playRequest.current;
    scrobbledPlay.current = null;
    armedPlay.current = null;
    setIsLoading(true);
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: "doNotMix",
      });

      // Large libraries freeze the player if every stream URL is queued at once.
      const windowStart = Math.max(
        0,
        Math.min(startIndex - 20, tracks.length - 100),
      );
      const queue = tracks.slice(windowStart, windowStart + 100);
      const queueIndex = startIndex - windowStart;

      const maxBitRate = bitrateFor(await loadPlaybackQuality());
      const [streamUrls, covers] = await Promise.all([
        getStreamUrls(
          credentials,
          queue.map((track) => track.id),
          maxBitRate,
        ),
        getCoverArtUrls(
          credentials,
          queue.flatMap((track) => (track.coverArt ? [track.coverArt] : [])),
          600,
        ),
      ]);

      if (request !== playRequest.current) {
        return;
      }

      playlist.pause();
      playlist.clear();
      queue.forEach((track) => {
        playlist.add({ uri: streamUrls[track.id], name: track.title });
      });

      const track = queue[queueIndex];
      setQueue(queue);
      setCoverUrls(covers);
      setContextName(nextContextName);
      playlist.skipTo(queueIndex);
      playlist.setActiveForLockScreen(
        true,
        {
          title: track.title,
          artist: track.artist,
          albumTitle: track.album,
          artworkUrl: track.coverArt ? covers[track.coverArt] : undefined,
        },
        {
          showNextTrack: queue.length > 1,
          showPreviousTrack: queue.length > 1,
        },
      );
      playlist.play();
    } catch (caught) {
      if (request === playRequest.current) {
        Alert.alert(
          "Playback failed",
          caught instanceof Error ? caught.message : "Could not start playback.",
        );
      }
    } finally {
      if (request === playRequest.current) {
        setIsLoading(false);
      }
    }
  }

  function togglePlayPause() {
    if (playback.playing) {
      playlist.pause();
    } else {
      playlist.play();
    }
  }

  return (
    <PlaybackContext.Provider
      value={{
        contextName,
        currentArtworkUrl,
        currentTrack,
        duration: playback.duration,
        hasNext,
        hasPrevious,
        isLoading,
        isPlaying: playback.playing,
        playTracks,
        next: () => playlist.next(),
        previous: () => playlist.previous(),
        position: playback.currentTime,
        resume: () => playlist.play(),
        seekTo: (seconds) => {
          void playlist.seekTo(seconds);
        },
        togglePlayPause,
      }}
    >
      {children}
    </PlaybackContext.Provider>
  );
}

export function usePlayback(): PlaybackContextValue {
  const playback = useContext(PlaybackContext);
  if (!playback) {
    throw new Error("usePlayback must be used inside PlaybackProvider");
  }
  return playback;
}
