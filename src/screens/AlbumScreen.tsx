import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getAlbum,
  getCoverArtUrls,
  type AlbumDetail,
  type ServerCredentials,
  type Track,
} from "../api/client";
import { CoverArt } from "../components/CoverArt";
import { formatTime } from "../formatTime";
import type { LibraryStackParamList } from "../navigation/types";
import { usePlayback } from "../playback/PlaybackProvider";
import { colors, layout, shadow } from "../theme";

type Props = {
  albumId: string;
  albumName: string;
  credentials: ServerCredentials;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Could not load this album.";
}

function shuffleTracks(tracks: Track[]): Track[] {
  const shuffled = [...tracks];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }
  return shuffled;
}

function formatAlbumDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? `${hours} hr ${rest} min` : `${hours} hr`;
}

function SkeletonAlbum({ artSize }: { artSize: number }) {
  return (
    <View style={styles.skeleton}>
      <View style={[styles.skeletonArt, { height: artSize, width: artSize }]} />
      <View style={[styles.skeletonLine, { marginTop: 20, width: "64%" }]} />
      <View style={[styles.skeletonLine, styles.skeletonLineShort]} />
      <View style={[styles.skeletonLine, styles.skeletonLineTiny]} />
      <View style={styles.skeletonRows}>
        {Array.from({ length: 6 }, (_, index) => (
          <View key={index} style={styles.skeletonRow}>
            <View style={styles.skeletonNumber} />
            <View style={[styles.skeletonLine, styles.skeletonTrackLine]} />
            <View style={styles.skeletonDuration} />
          </View>
        ))}
      </View>
    </View>
  );
}

type TrackRowProps = {
  active: boolean;
  index: number;
  onPress: () => void;
  track: Track;
};

function TrackRow({ active, index, onPress, track }: TrackRowProps) {
  return (
    <Pressable
      accessibilityLabel={`Play ${track.title}`}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.trackRow,
        pressed && styles.trackRowPressed,
      ]}
    >
      <Text style={[styles.trackNumber, active && styles.trackActive]}>
        {track.track ?? index + 1}
      </Text>
      <Text
        numberOfLines={1}
        style={[styles.trackTitle, active && styles.trackActive]}
      >
        {track.title}
      </Text>
      <Text style={[styles.trackDuration, active && styles.trackActive]}>
        {formatTime(track.duration)}
      </Text>
    </Pressable>
  );
}

export function AlbumScreen({ albumId, albumName, credentials }: Props) {
  const navigation =
    useNavigation<NativeStackNavigationProp<LibraryStackParamList>>();
  const { width } = useWindowDimensions();
  const { currentTrack, playTracks } = usePlayback();
  const artSize = Math.min(width - 96, 260);
  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | undefined>();
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setInitialLoading(true);
    setError(null);

    async function load() {
      try {
        const detail = await getAlbum(credentials, albumId);
        const covers = detail.coverArt
          ? await getCoverArtUrls(credentials, [detail.coverArt], 700)
          : {};
        if (!active) {
          return;
        }

        setAlbum(detail);
        setCoverUrl(detail.coverArt ? covers[detail.coverArt] : undefined);
      } catch (caught) {
        if (active) {
          setError(errorMessage(caught));
        }
      } finally {
        if (active) {
          setInitialLoading(false);
        }
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [albumId, credentials, reloadKey]);

  function startAlbum(shuffled: boolean) {
    if (!album || album.songs.length === 0) {
      return;
    }

    const songs = shuffled ? shuffleTracks(album.songs) : album.songs;
    void playTracks(songs, 0, album.name);
  }

  const totalSeconds = album
    ? album.songs.reduce((sum, song) => sum + (song.duration ?? 0), 0)
    : 0;
  const meta = album
    ? [
        album.year ? String(album.year) : undefined,
        `${album.songs.length} ${album.songs.length === 1 ? "song" : "songs"}`,
        totalSeconds > 0 ? formatAlbumDuration(totalSeconds) : undefined,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  return (
    <SafeAreaView edges={["top"]} style={styles.safe}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Ionicons color={colors.text} name="chevron-back" size={22} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>Album</Text>
          <Text numberOfLines={1} style={styles.headerTitle}>
            {album?.name ?? albumName}
          </Text>
        </View>
      </View>

      {initialLoading ? <SkeletonAlbum artSize={artSize} /> : null}

      {!initialLoading && error ? (
        <View style={styles.center}>
          <View style={styles.stateIcon}>
            <Ionicons color={colors.muted} name="cloud-offline-outline" size={22} />
          </View>
          <Text style={styles.stateTitle}>Could not load this album</Text>
          <Text style={styles.stateText}>{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setReloadKey((value) => value + 1)}
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
          >
            <Text style={styles.primaryBtnText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}

      {!initialLoading && !error && album ? (
        <FlatList
          contentContainerStyle={styles.listContent}
          data={album.songs}
          keyExtractor={(track) => track.id}
          ListHeaderComponent={
            <View style={styles.hero}>
              <View style={[styles.coverWrap, { height: artSize, width: artSize }]}>
                <CoverArt radius={16} size={artSize} uri={coverUrl} />
              </View>
              <Text style={styles.albumName}>{album.name}</Text>
              <Text numberOfLines={1} style={styles.artist}>
                {album.artist ?? "Unknown artist"}
              </Text>
              {meta ? <Text style={styles.meta}>{meta}</Text> : null}

              {album.songs.length > 0 ? (
                <View style={styles.actions}>
                  <Pressable
                    accessibilityLabel={`Play ${album.name}`}
                    accessibilityRole="button"
                    onPress={() => startAlbum(false)}
                    style={({ pressed }) => [
                      styles.playButton,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    <Ionicons color={colors.accentInk} name="play" size={16} />
                    <Text style={styles.playButtonText}>Play</Text>
                  </Pressable>
                  <Pressable
                    accessibilityLabel={`Shuffle ${album.name}`}
                    accessibilityRole="button"
                    onPress={() => startAlbum(true)}
                    style={({ pressed }) => [
                      styles.shuffleButton,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    <Ionicons color={colors.text} name="shuffle" size={16} />
                    <Text style={styles.shuffleButtonText}>Shuffle</Text>
                  </Pressable>
                </View>
              ) : null}

              <View style={styles.sectionRow}>
                <Text style={styles.sectionLabel}>Tracks</Text>
                <Text style={styles.sectionCount}>{album.songs.length}</Text>
              </View>
            </View>
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>No songs on this album.</Text>
          }
          renderItem={({ item, index }) => (
            <TrackRow
              active={currentTrack?.id === item.id}
              index={index}
              onPress={() => {
                void playTracks([item], 0, album.name);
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
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    paddingBottom: 12,
    paddingHorizontal: layout.gutter,
    paddingTop: 10,
  },
  back: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  pressed: {
    opacity: 0.62,
  },
  headerText: {
    flex: 1,
    gap: 3,
  },
  eyebrow: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  headerTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  listContent: {
    paddingBottom: 32,
  },
  hero: {
    alignItems: "center",
    paddingBottom: 6,
    paddingHorizontal: layout.gutter,
    paddingTop: 4,
  },
  coverWrap: {
    borderRadius: 16,
    ...shadow.card,
  },
  albumName: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: -0.5,
    marginTop: 20,
    textAlign: "center",
  },
  artist: {
    color: colors.textSoft,
    fontSize: 14,
    fontWeight: "500",
    marginTop: 4,
  },
  meta: {
    color: colors.faint,
    fontSize: 12,
    marginTop: 6,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  playButton: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: 999,
    flexDirection: "row",
    gap: 7,
    paddingHorizontal: 24,
    paddingVertical: 11,
  },
  playButtonText: {
    color: colors.accentInk,
    fontSize: 14,
    fontWeight: "700",
  },
  shuffleButton: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  shuffleButtonText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  buttonPressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.85,
  },
  sectionRow: {
    alignItems: "center",
    alignSelf: "stretch",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 26,
  },
  sectionLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  sectionCount: {
    color: colors.faint,
    fontSize: 11.5,
    fontVariant: ["tabular-nums"],
    fontWeight: "600",
  },
  trackRow: {
    alignItems: "center",
    borderRadius: 12,
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 9,
  },
  trackRowPressed: {
    backgroundColor: colors.surface,
  },
  trackNumber: {
    color: colors.faint,
    fontSize: 12.5,
    fontVariant: ["tabular-nums"],
    textAlign: "center",
    width: 26,
  },
  trackTitle: {
    color: colors.text,
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
  trackActive: {
    color: colors.accent,
  },
  trackDuration: {
    color: colors.faint,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  emptyText: {
    color: colors.muted,
    fontSize: 13,
    paddingHorizontal: 28,
    paddingVertical: 16,
    textAlign: "center",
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
  skeleton: {
    alignItems: "center",
    paddingHorizontal: layout.gutter,
    paddingTop: 4,
  },
  skeletonArt: {
    backgroundColor: colors.elevated,
    borderRadius: 16,
  },
  skeletonLine: {
    backgroundColor: colors.elevated,
    borderRadius: 4,
    height: 11,
  },
  skeletonLineShort: {
    height: 9,
    marginTop: 10,
    width: "34%",
  },
  skeletonLineTiny: {
    height: 8,
    marginTop: 8,
    width: "46%",
  },
  skeletonRows: {
    alignSelf: "stretch",
    gap: 14,
    marginTop: 30,
  },
  skeletonRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 8,
  },
  skeletonNumber: {
    backgroundColor: colors.elevated,
    borderRadius: 4,
    height: 9,
    width: 16,
  },
  skeletonTrackLine: {
    flex: 1,
  },
  skeletonDuration: {
    backgroundColor: colors.elevated,
    borderRadius: 4,
    height: 8,
    width: 28,
  },
});
