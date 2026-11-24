import {
  setAudioModeAsync,
  useAudioPlaylist,
  useAudioPlaylistStatus,
} from "expo-audio";
import { useEffect, useState } from "react";
import { Button, FlatList, Pressable, Text, View } from "react-native";

import {
  getAlbum,
  getArtist,
  getArtists,
  getStreamUrl,
  type Album,
  type Artist,
  type ServerCredentials,
  type Track,
} from "../api/client";

type Props = {
  credentials: ServerCredentials;
  onChangeServer: () => Promise<void>;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function formatDuration(seconds?: number): string {
  if (seconds === undefined) {
    return "";
  }

  const minutes = Math.floor(seconds / 60);
  const remainder = String(seconds % 60).padStart(2, "0");
  return ` (${minutes}:${remainder})`;
}

export function LibraryTestScreen({ credentials, onChangeServer }: Props) {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startingTrackId, setStartingTrackId] = useState<string | null>(null);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [queueAlbum, setQueueAlbum] = useState<Album | null>(null);

  const playlist = useAudioPlaylist();
  const playback = useAudioPlaylistStatus(playlist);
  const currentTrack = queue[playback.currentIndex];

  async function loadArtists() {
    setLoading(true);
    setError(null);
    try {
      setArtists(await getArtists(credentials));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadArtists();
  }, []);

  useEffect(() => {
    if (!currentTrack) {
      return;
    }

    playlist.updateLockScreenMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist ?? queueAlbum?.artist,
      albumTitle: queueAlbum?.name,
    });
  }, [currentTrack, playlist, queueAlbum]);

  async function openArtist(artist: Artist) {
    setSelectedArtist(artist);
    setAlbums([]);
    setSelectedAlbum(null);
    setTracks([]);
    setLoading(true);
    setError(null);

    try {
      setAlbums(await getArtist(credentials, artist.id));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  async function openAlbum(album: Album) {
    setSelectedAlbum(album);
    setTracks([]);
    setLoading(true);
    setError(null);

    try {
      setTracks(await getAlbum(credentials, album.id));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  async function startTrack(trackIndex: number) {
    const track = tracks[trackIndex];
    if (!selectedAlbum || !track) {
      return;
    }

    setStartingTrackId(track.id);
    setPlayerError(null);
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: "doNotMix",
      });

      const sources = await Promise.all(
        tracks.map(async (item) => ({
          uri: await getStreamUrl(credentials, item.id),
          name: item.title,
        })),
      );

      playlist.pause();
      playlist.clear();
      sources.forEach((source) => playlist.add(source));
      setQueue(tracks);
      setQueueAlbum(selectedAlbum);

      playlist.skipTo(trackIndex);
      playlist.setActiveForLockScreen(
        true,
        {
          title: track.title,
          artist: track.artist ?? selectedAlbum.artist,
          albumTitle: selectedAlbum.name,
        },
        {
          showNextTrack: tracks.length > 1,
          showPreviousTrack: tracks.length > 1,
        },
      );
      playlist.play();
    } catch (caught) {
      setPlayerError(errorMessage(caught));
    } finally {
      setStartingTrackId(null);
    }
  }

  function goBack() {
    setError(null);
    if (selectedAlbum) {
      setSelectedAlbum(null);
      setTracks([]);
      return;
    }
    if (selectedArtist) {
      setSelectedArtist(null);
      setAlbums([]);
    }
  }

  let title = "Artists";
  if (selectedAlbum) {
    title = selectedAlbum.name;
  } else if (selectedArtist) {
    title = selectedArtist.name;
  }

  return (
    <View style={{ flex: 1, padding: 20, paddingTop: 64 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {selectedArtist ? <Button title="Back" onPress={goBack} /> : null}
        </View>
        <Button
          title="Change server"
          onPress={() => {
            void onChangeServer();
          }}
        />
      </View>

      <Text style={{ fontSize: 24, fontWeight: "600", marginVertical: 16 }}>{title}</Text>

      {loading ? <Text>Loading...</Text> : null}

      {!loading && error ? (
        <View style={{ gap: 12 }}>
          <Text style={{ color: "#b00020" }}>{error}</Text>
          {!selectedArtist ? <Button title="Try again" onPress={loadArtists} /> : null}
        </View>
      ) : null}

      {!loading && !error && selectedAlbum ? (
        <FlatList
          style={{ flex: 1 }}
          data={tracks}
          keyExtractor={(track) => track.id}
          ListEmptyComponent={<Text>No tracks found.</Text>}
          renderItem={({ item, index }) => (
            <Pressable
              disabled={startingTrackId !== null}
              onPress={() => void startTrack(index)}
              style={{ paddingVertical: 8 }}
            >
              <Text style={{ color: "#111111" }}>
                {item.track ?? index + 1}. {item.title}
                {formatDuration(item.duration)}
              </Text>
              {startingTrackId === item.id ? (
                <Text style={{ color: "#555555" }}>Starting...</Text>
              ) : null}
            </Pressable>
          )}
        />
      ) : null}

      {!loading && !error && selectedArtist && !selectedAlbum ? (
        <FlatList
          style={{ flex: 1 }}
          data={albums}
          keyExtractor={(album) => album.id}
          ListEmptyComponent={<Text>No albums found.</Text>}
          renderItem={({ item }) => (
            <Button title={item.name} onPress={() => void openAlbum(item)} />
          )}
        />
      ) : null}

      {!loading && !error && !selectedArtist ? (
        <FlatList
          style={{ flex: 1 }}
          data={artists}
          keyExtractor={(artist) => artist.id}
          ListEmptyComponent={<Text>No artists found.</Text>}
          renderItem={({ item }) => (
            <Button title={item.name} onPress={() => void openArtist(item)} />
          )}
        />
      ) : null}

      {playerError ? (
        <Text style={{ color: "#b00020", paddingVertical: 8 }}>{playerError}</Text>
      ) : null}

      {currentTrack ? (
        <View
          style={{
            borderTopColor: "#dddddd",
            borderTopWidth: 1,
            gap: 4,
            paddingTop: 12,
          }}
        >
          <Text style={{ color: "#111111", fontWeight: "600" }} numberOfLines={1}>
            {currentTrack.title}
          </Text>
          <Text style={{ color: "#555555" }} numberOfLines={1}>
            {currentTrack.artist ?? queueAlbum?.artist ?? "Unknown artist"}
          </Text>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              paddingVertical: 4,
            }}
          >
            <Button title="Previous" onPress={() => playlist.previous()} />
            <Button
              title={playback.playing ? "Pause" : "Play"}
              onPress={() => {
                if (playback.playing) {
                  playlist.pause();
                } else {
                  playlist.play();
                }
              }}
            />
            <Button title="Next" onPress={() => playlist.next()} />
          </View>
        </View>
      ) : null}
    </View>
  );
}
