import { useEffect, useState } from "react";
import { Button, FlatList, Pressable, Text, View } from "react-native";

import {
  getAlbum,
  getArtist,
  getArtists,
  type Album,
  type Artist,
  type ServerCredentials,
  type Track,
} from "../api/client";
import { PlaybackBar } from "../playback/PlaybackBar";
import { playAlbum } from "../playback/player";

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
    if (!selectedAlbum) {
      return;
    }

    setStartingTrackId(tracks[trackIndex]?.id ?? null);
    setPlayerError(null);
    try {
      await playAlbum(credentials, selectedAlbum, tracks, trackIndex);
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

      <PlaybackBar />
    </View>
  );
}
