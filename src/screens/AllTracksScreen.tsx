import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getAllTracks,
  getCoverArtUrls,
  type ServerCredentials,
  type Track,
} from "../api/client";
import { SongRow } from "../components/SongRow";
import type { LibraryStackParamList } from "../navigation/types";
import { usePlayback } from "../playback/PlaybackProvider";
import { colors } from "../theme";

type Props = {
  credentials: ServerCredentials;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Could not load your tracks.";
}

export function AllTracksScreen({ credentials }: Props) {
  const navigation =
    useNavigation<NativeStackNavigationProp<LibraryStackParamList>>();
  const { currentTrack, playTracks } = usePlayback();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadTracks() {
      setLoading(true);
      setError(null);
      try {
        const allTracks = await getAllTracks(credentials);
        if (!active) {
          return;
        }
        setTracks(allTracks);

        const covers = await getCoverArtUrls(
          credentials,
          allTracks.flatMap((track) =>
            track.coverArt ? [track.coverArt] : [],
          ),
          200,
        );
        if (active) {
          setCoverUrls(covers);
        }
      } catch (caught) {
        if (active) {
          setError(errorMessage(caught));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadTracks();
    return () => {
      active = false;
    };
  }, [credentials, reloadKey]);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          alignItems: "center",
          flexDirection: "row",
          gap: 8,
          paddingHorizontal: 12,
          paddingVertical: 8,
        }}
      >
        <Pressable
          accessibilityLabel="Back to library"
          accessibilityRole="button"
          hitSlop={10}
          onPress={() => navigation.goBack()}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, padding: 8 })}
        >
          <Ionicons color={colors.text} name="chevron-back" size={26} />
        </Pressable>
        <View>
          <Text style={{ color: colors.text, fontSize: 22, fontWeight: "700" }}>
            All Tracks
          </Text>
          {!loading && !error ? (
            <Text style={{ color: colors.muted, fontSize: 12 }}>
              {tracks.length} {tracks.length === 1 ? "song" : "songs"}
            </Text>
          ) : null}
        </View>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={colors.accent} size="large" />
          <Text style={{ color: colors.muted, marginTop: 16 }}>
            Loading your library...
          </Text>
        </View>
      ) : null}

      {!loading && error ? (
        <View
          style={{
            alignItems: "center",
            flex: 1,
            gap: 14,
            justifyContent: "center",
            padding: 24,
          }}
        >
          <Text style={{ color: colors.danger, textAlign: "center" }}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setReloadKey((value) => value + 1)}
            style={({ pressed }) => ({
              backgroundColor: colors.text,
              borderRadius: 999,
              opacity: pressed ? 0.7 : 1,
              paddingHorizontal: 20,
              paddingVertical: 10,
            })}
          >
            <Text style={{ color: colors.background, fontWeight: "700" }}>
              Try again
            </Text>
          </Pressable>
        </View>
      ) : null}

      {!loading && !error ? (
        <FlatList
          contentContainerStyle={{ paddingBottom: 20 }}
          data={tracks}
          keyExtractor={(track) => track.id}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text style={{ color: colors.muted, padding: 20 }}>
              No tracks found.
            </Text>
          }
          renderItem={({ item, index }) => (
            <SongRow
              active={currentTrack?.id === item.id}
              artworkUrl={item.coverArt ? coverUrls[item.coverArt] : undefined}
              onPress={() => {
                void playTracks(tracks, index, "All Tracks");
              }}
              track={item}
            />
          )}
        />
      ) : null}
    </SafeAreaView>
  );
}
