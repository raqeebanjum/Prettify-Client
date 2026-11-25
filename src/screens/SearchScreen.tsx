import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getCoverArtUrls,
  searchTracks,
  type ServerCredentials,
  type Track,
} from "../api/client";
import { SongRow } from "../components/SongRow";
import { usePlayback } from "../playback/PlaybackProvider";
import { colors } from "../theme";

type Props = {
  credentials: ServerCredentials;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Search failed.";
}

export function SearchScreen({ credentials }: Props) {
  const { currentTrack, playTracks } = usePlayback();
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const term = query.trim();
    if (!term) {
      setTracks([]);
      setCoverUrls({});
      setLoading(false);
      setError(null);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    const timer = setTimeout(async () => {
      try {
        const results = await searchTracks(credentials, term);
        const covers = await getCoverArtUrls(
          credentials,
          results.flatMap((track) => (track.coverArt ? [track.coverArt] : [])),
          200,
        );
        if (active) {
          setTracks(results);
          setCoverUrls(covers);
        }
      } catch (caught) {
        if (active) {
          setTracks([]);
          setError(errorMessage(caught));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [credentials, query, retryKey]);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.background }}>
      <Text
        style={{
          color: colors.text,
          fontSize: 30,
          fontWeight: "700",
          paddingHorizontal: 20,
          paddingTop: 8,
        }}
      >
        Search
      </Text>

      <View
        style={{
          alignItems: "center",
          backgroundColor: colors.elevated,
          borderRadius: 8,
          flexDirection: "row",
          gap: 8,
          marginHorizontal: 20,
          marginTop: 18,
          paddingHorizontal: 12,
        }}
      >
        <Ionicons color={colors.muted} name="search" size={21} />
        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={setQuery}
          placeholder="Songs or artists"
          placeholderTextColor={colors.muted}
          returnKeyType="search"
          style={{
            color: colors.text,
            flex: 1,
            fontSize: 16,
            paddingVertical: 12,
          }}
          value={query}
        />
        {query ? (
          <Pressable
            accessibilityLabel="Clear search"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setQuery("")}
          >
            <Ionicons color={colors.muted} name="close-circle" size={20} />
          </Pressable>
        ) : null}
      </View>

      {!query.trim() ? (
        <View
          style={{
            alignItems: "center",
            flex: 1,
            justifyContent: "center",
            padding: 32,
          }}
        >
          <Ionicons color={colors.muted} name="search" size={42} />
          <Text
            style={{
              color: colors.text,
              fontSize: 20,
              fontWeight: "700",
              marginTop: 16,
            }}
          >
            Search for songs
          </Text>
          <Text
            style={{
              color: colors.muted,
              marginTop: 6,
              textAlign: "center",
            }}
          >
            Find a track by its title or artist.
          </Text>
        </View>
      ) : null}

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", paddingTop: 40 }}>
          <ActivityIndicator color={colors.accent} size="large" />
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
            onPress={() => setRetryKey((value) => value + 1)}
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

      {!loading && !error && query.trim() ? (
        <FlatList
          contentContainerStyle={{ paddingBottom: 20 }}
          data={tracks}
          keyExtractor={(track) => track.id}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text style={{ color: colors.muted, padding: 20 }}>
              No songs found.
            </Text>
          }
          ListHeaderComponent={
            tracks.length > 0 ? (
              <Text
                style={{
                  color: colors.text,
                  fontSize: 16,
                  fontWeight: "700",
                  paddingHorizontal: 20,
                  paddingVertical: 16,
                }}
              >
                Songs
              </Text>
            ) : undefined
          }
          renderItem={({ item, index }) => (
            <SongRow
              active={currentTrack?.id === item.id}
              artworkUrl={item.coverArt ? coverUrls[item.coverArt] : undefined}
              onPress={() => {
                void playTracks(tracks, index, "Search");
              }}
              track={item}
            />
          )}
        />
      ) : null}
    </SafeAreaView>
  );
}
