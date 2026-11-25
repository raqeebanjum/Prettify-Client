import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getCoverArtUrls,
  getTracksPage,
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

const PAGE_SIZE = 100;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Could not load your tracks.";
}

export function AllTracksScreen({ credentials }: Props) {
  const navigation =
    useNavigation<NativeStackNavigationProp<LibraryStackParamList>>();
  const { currentTrack, playTracks } = usePlayback();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const offsetRef = useRef(0);
  const hasMoreRef = useRef(true);
  const busyRef = useRef(false);
  const generationRef = useRef(0);

  useEffect(() => {
    const generation = ++generationRef.current;
    offsetRef.current = 0;
    hasMoreRef.current = true;
    busyRef.current = true;
    setTracks([]);
    setCoverUrls({});
    setInitialLoading(true);
    setLoadingMore(false);
    setHasMore(true);
    setError(null);

    async function loadFirstPage() {
      try {
        const page = await getTracksPage(credentials, 0, PAGE_SIZE);
        const covers = await getCoverArtUrls(
          credentials,
          page.flatMap((track) => (track.coverArt ? [track.coverArt] : [])),
          200,
        );
        if (generation !== generationRef.current) {
          return;
        }

        setTracks(page);
        setCoverUrls(covers);
        offsetRef.current = page.length;
        hasMoreRef.current = page.length === PAGE_SIZE;
        setHasMore(hasMoreRef.current);
      } catch (caught) {
        if (generation === generationRef.current) {
          setError(errorMessage(caught));
        }
      } finally {
        if (generation === generationRef.current) {
          setInitialLoading(false);
          busyRef.current = false;
        }
      }
    }

    void loadFirstPage();
    return () => {
      if (generation === generationRef.current) {
        generationRef.current += 1;
      }
    };
  }, [credentials, reloadKey]);

  async function loadNextPage() {
    if (busyRef.current || !hasMoreRef.current) {
      return;
    }

    const generation = generationRef.current;
    busyRef.current = true;
    setLoadingMore(true);
    setError(null);

    try {
      const page = await getTracksPage(
        credentials,
        offsetRef.current,
        PAGE_SIZE,
      );
      const covers = await getCoverArtUrls(
        credentials,
        page.flatMap((track) => (track.coverArt ? [track.coverArt] : [])),
        200,
      );
      if (generation !== generationRef.current) {
        return;
      }

      setTracks((current) => [...current, ...page]);
      setCoverUrls((current) => ({ ...current, ...covers }));
      offsetRef.current += page.length;
      hasMoreRef.current = page.length === PAGE_SIZE;
      setHasMore(hasMoreRef.current);
    } catch (caught) {
      if (generation === generationRef.current) {
        setError(errorMessage(caught));
      }
    } finally {
      if (generation === generationRef.current) {
        setLoadingMore(false);
        busyRef.current = false;
      }
    }
  }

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
          {!initialLoading && tracks.length > 0 ? (
            <Text style={{ color: colors.muted, fontSize: 12 }}>
              {tracks.length}
              {hasMore ? "+" : ""} songs
            </Text>
          ) : null}
        </View>
      </View>

      {initialLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={colors.accent} size="large" />
          <Text style={{ color: colors.muted, marginTop: 16 }}>
            Loading your library...
          </Text>
        </View>
      ) : null}

      {!initialLoading && error && tracks.length === 0 ? (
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

      {!initialLoading && tracks.length > 0 ? (
        <FlatList
          contentContainerStyle={{ paddingBottom: 20 }}
          data={tracks}
          keyExtractor={(track) => track.id}
          keyboardShouldPersistTaps="handled"
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                color={colors.accent}
                style={{ paddingVertical: 20 }}
              />
            ) : error ? (
              <View style={{ alignItems: "center", padding: 20 }}>
                <Text style={{ color: colors.danger, marginBottom: 12 }}>
                  {error}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    void loadNextPage();
                  }}
                >
                  <Text style={{ color: colors.text, fontWeight: "700" }}>
                    Try again
                  </Text>
                </Pressable>
              </View>
            ) : undefined
          }
          onEndReached={() => {
            void loadNextPage();
          }}
          onEndReachedThreshold={0.6}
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

      {!initialLoading && !error && tracks.length === 0 ? (
        <Text style={{ color: colors.muted, padding: 20 }}>No tracks found.</Text>
      ) : null}
    </SafeAreaView>
  );
}
