import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getCoverArtUrls,
  getNewestAlbums,
  getRandomSongs,
  getRecentAlbums,
  type Album,
  type ServerCredentials,
} from "../api/client";
import { AlbumCard } from "../components/AlbumCard";
import type { HomeStackParamList } from "../navigation/types";
import { usePlayback } from "../playback/PlaybackProvider";
import { serverLabel } from "../serverLabel";
import { colors, fonts, layout } from "../theme";

type Props = {
  credentials: ServerCredentials;
};

const ALBUM_LIMIT = 12;
const SHUFFLE_SIZE = 100;

function greetingForHour(hour: number): string {
  if (hour < 12) {
    return "Good morning";
  }
  if (hour < 18) {
    return "Good afternoon";
  }
  return "Good evening";
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Could not load your home screen.";
}

type ShelfProps = {
  albums: Album[];
  coverUrls: Record<string, string>;
  onOpenAlbum: (album: Album) => void;
  size: number;
  title: string;
};

function Shelf({ albums, coverUrls, onOpenAlbum, size, title }: ShelfProps) {
  if (albums.length === 0) {
    return null;
  }

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <ScrollView
        contentContainerStyle={styles.shelfContent}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        {albums.map((album) => (
          <AlbumCard
            album={album}
            artworkUrl={album.coverArt ? coverUrls[album.coverArt] : undefined}
            key={album.id}
            onPress={() => onOpenAlbum(album)}
            size={size}
          />
        ))}
      </ScrollView>
    </View>
  );
}

export function HomeScreen({ credentials }: Props) {
  const navigation =
    useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const { playTracks } = usePlayback();
  const { width } = useWindowDimensions();
  const albumSize = Math.min(156, width * 0.36);
  const [recentAlbums, setRecentAlbums] = useState<Album[]>([]);
  const [newestAlbums, setNewestAlbums] = useState<Album[]>([]);
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [shuffling, setShuffling] = useState(false);
  const hasLoadedRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      if (!hasLoadedRef.current) {
        setLoading(true);
        setError(null);
      }

      async function load() {
        try {
          const [recent, newest] = await Promise.all([
            getRecentAlbums(credentials, ALBUM_LIMIT),
            getNewestAlbums(credentials, ALBUM_LIMIT),
          ]);
          const covers = await getCoverArtUrls(
            credentials,
            [...recent, ...newest].flatMap((album) =>
              album.coverArt ? [album.coverArt] : [],
            ),
            300,
          );
          if (!active) {
            return;
          }

          setRecentAlbums(recent);
          setNewestAlbums(newest);
          setCoverUrls(covers);
          setError(null);
          hasLoadedRef.current = true;
          setLoaded(true);
        } catch (caught) {
          if (active && !hasLoadedRef.current) {
            setError(errorMessage(caught));
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      void load();

      return () => {
        active = false;
      };
    }, [credentials, reloadKey]),
  );

  async function shuffleAll() {
    if (shuffling) {
      return;
    }

    setShuffling(true);
    try {
      const tracks = await getRandomSongs(credentials, SHUFFLE_SIZE);
      if (tracks.length === 0) {
        Alert.alert(
          "Nothing to shuffle",
          "Add some music to the server first.",
        );
        return;
      }
      await playTracks(tracks, 0, "Shuffle");
    } catch (caught) {
      Alert.alert(
        "Could not start shuffle",
        caught instanceof Error ? caught.message : "Try again.",
      );
    } finally {
      setShuffling(false);
    }
  }

  function openAlbum(album: Album) {
    navigation.navigate("Album", {
      albumId: album.id,
      albumName: album.name,
    });
  }

  const greeting = greetingForHour(new Date().getHours());
  const showInitialLoading = loading && !loaded;
  const showError = error !== null && !loaded;
  const showEmpty =
    loaded && recentAlbums.length === 0 && newestAlbums.length === 0;

  return (
    <SafeAreaView edges={["top"]} style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.greeting}>
            {greeting}
          </Text>
          <View style={styles.serverRow}>
            <View style={styles.statusDot} />
            <Text numberOfLines={1} style={styles.serverText}>
              {serverLabel(credentials.serverUrl)}
            </Text>
          </View>
        </View>

        <Pressable
          accessibilityLabel="Shuffle all songs"
          accessibilityRole="button"
          accessibilityState={{ disabled: shuffling }}
          disabled={shuffling}
          onPress={() => {
            void shuffleAll();
          }}
          style={({ pressed }) => [
            styles.shuffleCard,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.shuffleIcon}>
            {shuffling ? (
              <ActivityIndicator color={colors.accentInk} size="small" />
            ) : (
              <Ionicons color={colors.accentInk} name="shuffle" size={22} />
            )}
          </View>
          <View style={styles.shuffleText}>
            <Text style={styles.shuffleTitle}>Shuffle all</Text>
            <Text style={styles.shuffleSubtitle}>
              Random songs from your library
            </Text>
          </View>
          <Ionicons color={colors.faint} name="play" size={18} />
        </Pressable>

        {showInitialLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.accent} />
          </View>
        ) : null}

        {showError ? (
          <View style={styles.center}>
            <View style={styles.stateIcon}>
              <Ionicons
                color={colors.muted}
                name="cloud-offline-outline"
                size={22}
              />
            </View>
            <Text style={styles.stateTitle}>Could not load home</Text>
            <Text style={styles.stateText}>{error}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setReloadKey((value) => value + 1)}
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryBtnText}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        {!showInitialLoading && !showError ? (
          <>
            <Shelf
              albums={recentAlbums}
              coverUrls={coverUrls}
              onOpenAlbum={openAlbum}
              size={albumSize}
              title="Jump back in"
            />
            <Shelf
              albums={newestAlbums}
              coverUrls={coverUrls}
              onOpenAlbum={openAlbum}
              size={albumSize}
              title="Recently added"
            />
            {showEmpty ? (
              <Text style={styles.emptyHint}>
                New and recently played albums will appear here.
              </Text>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    backgroundColor: colors.background,
    flex: 1,
  },
  content: {
    paddingBottom: 40,
  },
  header: {
    gap: 8,
    paddingBottom: 22,
    paddingHorizontal: layout.gutter,
    paddingTop: 16,
  },
  greeting: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 40,
    letterSpacing: -0.6,
    lineHeight: 46,
  },
  serverRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 7,
  },
  statusDot: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    height: 5,
    width: 5,
  },
  serverText: {
    color: colors.muted,
    flex: 1,
    fontSize: 12,
    fontWeight: "500",
    letterSpacing: 0.1,
  },
  shuffleCard: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 14,
    marginHorizontal: layout.gutter,
    padding: 14,
  },
  shuffleIcon: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: 999,
    height: 46,
    justifyContent: "center",
    width: 46,
  },
  shuffleText: {
    flex: 1,
    gap: 2,
  },
  shuffleTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  shuffleSubtitle: {
    color: colors.muted,
    fontSize: 12,
  },
  section: {
    marginTop: 28,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.3,
    paddingHorizontal: layout.gutter,
  },
  shelfContent: {
    gap: 14,
    paddingHorizontal: layout.gutter,
    paddingTop: 10,
  },
  loading: {
    alignItems: "center",
    paddingVertical: 48,
  },
  center: {
    alignItems: "center",
    padding: 32,
    paddingTop: 44,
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
  emptyHint: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    paddingHorizontal: layout.gutter,
    paddingTop: 28,
    textAlign: "center",
  },
  pressed: {
    opacity: 0.62,
  },
});
