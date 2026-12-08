import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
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
import { colors, layout } from "../theme";

type Props = {
  credentials: ServerCredentials;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Search failed.";
}

function SkeletonList() {
  return (
    <View style={styles.skeletonList}>
      {Array.from({ length: 6 }, (_, index) => (
        <View key={index} style={styles.skeletonRow}>
          <View style={styles.skeletonArt} />
          <View style={styles.skeletonText}>
            <View style={[styles.skeletonLine, { width: "58%" }]} />
            <View style={[styles.skeletonLine, styles.skeletonLineShort]} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function SearchScreen({ credentials }: Props) {
  const { currentTrack, playTracks } = usePlayback();
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [focused, setFocused] = useState(false);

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

  const term = query.trim();

  return (
    <SafeAreaView edges={["top"]} style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>Find</Text>
        <Text style={styles.title}>Search</Text>
      </View>

      <View style={[styles.searchBox, focused && styles.searchBoxFocused]}>
        <Ionicons color={focused ? colors.accent : colors.muted} name="search" size={19} />
        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          onBlur={() => setFocused(false)}
          onChangeText={setQuery}
          onFocus={() => setFocused(true)}
          placeholder="Songs or artists"
          placeholderTextColor={colors.faint}
          returnKeyType="search"
          style={styles.input}
          value={query}
        />
        {query ? (
          <Pressable
            accessibilityLabel="Clear search"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setQuery("")}
          >
            <Ionicons color={colors.muted} name="close-circle" size={19} />
          </Pressable>
        ) : null}
      </View>

      {!term ? (
        <View style={styles.center}>
          <View style={styles.stateIcon}>
            <Ionicons color={colors.accent} name="search" size={22} />
          </View>
          <Text style={styles.stateTitle}>Search your library</Text>
          <Text style={styles.stateText}>
            Find a track by its title or artist. Results appear as you type.
          </Text>
        </View>
      ) : null}

      {term && loading ? <SkeletonList /> : null}

      {term && !loading && error ? (
        <View style={styles.center}>
          <View style={styles.stateIcon}>
            <Ionicons color={colors.danger} name="alert-circle-outline" size={22} />
          </View>
          <Text style={styles.stateTitle}>Search failed</Text>
          <Text style={styles.stateText}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setRetryKey((value) => value + 1)}
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
          >
            <Text style={styles.primaryBtnText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}

      {term && !loading && !error ? (
        <FlatList
          contentContainerStyle={styles.listContent}
          data={tracks}
          keyExtractor={(track) => track.id}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View style={styles.center}>
              <View style={styles.stateIcon}>
                <Ionicons color={colors.muted} name="musical-notes-outline" size={22} />
              </View>
              <Text style={styles.stateTitle}>No songs found</Text>
              <Text style={styles.stateText}>
                Nothing matches “{term}”. Try a shorter title or the artist name.
              </Text>
            </View>
          }
          ListHeaderComponent={
            tracks.length > 0 ? (
              <View style={styles.resultsHead}>
                <Text style={styles.resultsTitle}>Songs</Text>
                <Text style={styles.resultsCount}>{tracks.length}</Text>
              </View>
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

const styles = StyleSheet.create({
  safe: {
    backgroundColor: colors.background,
    flex: 1,
  },
  header: {
    gap: 6,
    paddingBottom: 16,
    paddingHorizontal: layout.gutter,
    paddingTop: 10,
  },
  eyebrow: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.6,
    textTransform: "uppercase",
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.8,
  },
  searchBox: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    marginHorizontal: layout.gutter,
    paddingHorizontal: 13,
  },
  searchBoxFocused: {
    borderColor: "rgba(30, 215, 96, 0.55)",
    backgroundColor: colors.elevated,
  },
  input: {
    color: colors.text,
    flex: 1,
    fontSize: 15.5,
    paddingVertical: 13,
  },
  pressed: {
    opacity: 0.62,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 24,
    paddingTop: 4,
  },
  resultsHead: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: layout.gutter,
    paddingBottom: 6,
    paddingTop: 18,
  },
  resultsTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  resultsCount: {
    color: colors.faint,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  skeletonList: {
    gap: 6,
    paddingHorizontal: layout.gutter,
    paddingTop: 18,
  },
  skeletonRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    paddingVertical: 7,
  },
  skeletonArt: {
    backgroundColor: colors.elevated,
    borderRadius: 9,
    height: 52,
    width: 52,
  },
  skeletonText: {
    flex: 1,
    gap: 8,
  },
  skeletonLine: {
    backgroundColor: colors.elevated,
    borderRadius: 4,
    height: 10,
  },
  skeletonLineShort: {
    height: 8,
    width: "36%",
  },
  center: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 32,
  },
  stateIcon: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    height: 52,
    justifyContent: "center",
    marginBottom: 16,
    width: 52,
  },
  stateTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  stateText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
    maxWidth: 280,
    textAlign: "center",
  },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    marginTop: 20,
    paddingHorizontal: 22,
    paddingVertical: 11,
  },
  primaryBtnText: {
    color: colors.accentInk,
    fontSize: 14,
    fontWeight: "700",
  },
});
