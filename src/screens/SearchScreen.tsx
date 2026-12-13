import Ionicons from "@expo/vector-icons/Ionicons";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Keyboard,
  Pressable,
  ScrollView,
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
import type { MainTabParamList } from "../navigation/types";
import { usePlayback } from "../playback/PlaybackProvider";
import { addRecentSearch, removeRecentSearch } from "../recentSearches";
import {
  loadRecentSearches,
  saveRecentSearches,
} from "../storage/recentSearches";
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
  const navigation =
    useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const { currentTrack, playTracks } = usePlayback();
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [focused, setFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const recentSearchesRef = useRef<string[]>([]);

  useEffect(() => {
    let active = true;

    void loadRecentSearches().then((saved) => {
      if (active) {
        recentSearchesRef.current = saved;
        setRecentSearches(saved);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return navigation.addListener("tabPress", () => {
      if (!navigation.isFocused()) {
        return;
      }

      Keyboard.dismiss();
      setQuery("");
    });
  }, [navigation]);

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

  function commitRecentSearches(next: string[]) {
    recentSearchesRef.current = next;
    setRecentSearches(next);
    void saveRecentSearches(next);
  }

  function rememberSearch(value: string) {
    const next = addRecentSearch(recentSearchesRef.current, value);
    if (next !== recentSearchesRef.current) {
      commitRecentSearches(next);
    }
  }

  function forgetSearch(value: string) {
    const next = removeRecentSearch(recentSearchesRef.current, value);
    if (next.length !== recentSearchesRef.current.length) {
      commitRecentSearches(next);
    }
  }

  function clearRecentSearches() {
    commitRecentSearches([]);
  }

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
          onSubmitEditing={() => rememberSearch(query)}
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

      {!term && recentSearches.length === 0 ? (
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

      {!term && recentSearches.length > 0 ? (
        <ScrollView
          contentContainerStyle={styles.recentContent}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.recentHead}>
            <Text style={styles.eyebrow}>Recent searches</Text>
            <Pressable
              accessibilityLabel="Clear recent searches"
              accessibilityRole="button"
              hitSlop={12}
              onPress={clearRecentSearches}
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <Text style={styles.recentClear}>Clear</Text>
            </Pressable>
          </View>

          {recentSearches.map((search) => (
            <View key={search} style={styles.recentRow}>
              <Pressable
                accessibilityLabel={`Search for ${search}`}
                accessibilityRole="button"
                onPress={() => {
                  setQuery(search);
                  Keyboard.dismiss();
                }}
                style={({ pressed }) => [
                  styles.recentTerm,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons color={colors.faint} name="time-outline" size={17} />
                <Text numberOfLines={1} style={styles.recentTermText}>
                  {search}
                </Text>
              </Pressable>
              <Pressable
                accessibilityLabel={`Remove ${search} from recent searches`}
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => forgetSearch(search)}
                style={({ pressed }) => [
                  styles.recentRemove,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons color={colors.faint} name="close" size={17} />
              </Pressable>
            </View>
          ))}
        </ScrollView>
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
                rememberSearch(term);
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
    borderColor: colors.accentBorder,
    backgroundColor: colors.elevated,
  },
  input: {
    color: colors.text,
    flex: 1,
    fontSize: 15.5,
    paddingVertical: 13,
  },
  recentContent: {
    paddingBottom: 24,
    paddingHorizontal: layout.gutter,
    paddingTop: 22,
  },
  recentHead: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 6,
  },
  recentClear: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "700",
  },
  recentRow: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
  },
  recentTerm: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 12,
    paddingVertical: 13,
  },
  recentTermText: {
    color: colors.text,
    flex: 1,
    fontSize: 15.5,
  },
  recentRemove: {
    alignItems: "center",
    height: 34,
    justifyContent: "center",
    width: 34,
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
