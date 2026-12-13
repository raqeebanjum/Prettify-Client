import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getAlbumsPage,
  getCoverArtUrls,
  type Album,
  type ServerCredentials,
} from "../api/client";
import { AlbumCard } from "../components/AlbumCard";
import type { LibraryStackParamList } from "../navigation/types";
import { colors, layout } from "../theme";

type Props = {
  credentials: ServerCredentials;
};

const PAGE_SIZE = 40;
const GRID_GAP = 14;
const SKELETON_CARDS = 6;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Could not load your albums.";
}

function SkeletonGrid({ cardSize }: { cardSize: number }) {
  return (
    <View style={styles.skeletonGrid}>
      {Array.from({ length: SKELETON_CARDS }, (_, index) => (
        <View key={index} style={{ width: cardSize }}>
          <View
            style={[styles.skeletonArt, { height: cardSize, width: cardSize }]}
          />
          <View style={[styles.skeletonLine, { marginTop: 10, width: "78%" }]} />
          <View style={[styles.skeletonLine, styles.skeletonLineShort]} />
        </View>
      ))}
    </View>
  );
}

export function AlbumsScreen({ credentials }: Props) {
  const navigation =
    useNavigation<NativeStackNavigationProp<LibraryStackParamList>>();
  const { width } = useWindowDimensions();
  const cardSize = Math.max(
    0,
    (width - layout.gutter * 2 - GRID_GAP) / 2,
  );
  const [albums, setAlbums] = useState<Album[]>([]);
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
    setAlbums([]);
    setCoverUrls({});
    setInitialLoading(true);
    setLoadingMore(false);
    setHasMore(true);
    setError(null);

    async function loadFirstPage() {
      try {
        const page = await getAlbumsPage(credentials, 0, PAGE_SIZE);
        const covers = await getCoverArtUrls(
          credentials,
          page.flatMap((album) => (album.coverArt ? [album.coverArt] : [])),
          400,
        );
        if (generation !== generationRef.current) {
          return;
        }

        setAlbums(page);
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
      const page = await getAlbumsPage(
        credentials,
        offsetRef.current,
        PAGE_SIZE,
      );
      const covers = await getCoverArtUrls(
        credentials,
        page.flatMap((album) => (album.coverArt ? [album.coverArt] : [])),
        400,
      );
      if (generation !== generationRef.current) {
        return;
      }

      setAlbums((current) => [...current, ...page]);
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
    <SafeAreaView edges={["top"]} style={styles.safe}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Back to library"
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Ionicons color={colors.text} name="chevron-back" size={22} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>Collection</Text>
          <Text style={styles.title}>Albums</Text>
        </View>
        {!initialLoading && albums.length > 0 ? (
          <View style={styles.countPill}>
            <Text style={styles.countText}>
              {albums.length}
              {hasMore ? "+" : ""}
            </Text>
          </View>
        ) : null}
      </View>

      {initialLoading ? <SkeletonGrid cardSize={cardSize} /> : null}

      {!initialLoading && error && albums.length === 0 ? (
        <View style={styles.center}>
          <View style={styles.stateIcon}>
            <Ionicons color={colors.muted} name="cloud-offline-outline" size={22} />
          </View>
          <Text style={styles.stateTitle}>Could not load your albums</Text>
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

      {!initialLoading && albums.length > 0 ? (
        <FlatList
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.listContent}
          data={albums}
          keyExtractor={(album) => album.id}
          numColumns={2}
          onEndReached={() => {
            void loadNextPage();
          }}
          onEndReachedThreshold={0.6}
          renderItem={({ item }) => (
            <AlbumCard
              album={item}
              artworkUrl={item.coverArt ? coverUrls[item.coverArt] : undefined}
              onPress={() =>
                navigation.navigate("Album", {
                  albumId: item.id,
                  albumName: item.name,
                })
              }
              size={cardSize}
            />
          )}
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footer}>
                <ActivityIndicator color={colors.accent} />
              </View>
            ) : error ? (
              <View style={styles.footer}>
                <Text style={styles.footerError}>{error}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    void loadNextPage();
                  }}
                  style={({ pressed }) => [styles.linkBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.linkText}>Try again</Text>
                </Pressable>
              </View>
            ) : !hasMore ? (
              <Text style={styles.endText}>End of albums</Text>
            ) : undefined
          }
        />
      ) : null}

      {!initialLoading && !error && albums.length === 0 ? (
        <View style={styles.center}>
          <View style={styles.stateIcon}>
            <Ionicons color={colors.muted} name="albums-outline" size={22} />
          </View>
          <Text style={styles.stateTitle}>No albums yet</Text>
          <Text style={styles.stateText}>
            Add a music folder from the server console, then scan it.
          </Text>
        </View>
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
    paddingBottom: 14,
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
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  countPill: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  countText: {
    color: colors.muted,
    fontSize: 11.5,
    fontVariant: ["tabular-nums"],
    fontWeight: "600",
  },
  listContent: {
    paddingBottom: 24,
    paddingHorizontal: layout.gutter,
  },
  gridRow: {
    gap: GRID_GAP,
  },
  skeletonGrid: {
    columnGap: GRID_GAP,
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: layout.gutter,
    paddingTop: 4,
    rowGap: 18,
  },
  skeletonArt: {
    backgroundColor: colors.elevated,
    borderRadius: 12,
  },
  skeletonLine: {
    backgroundColor: colors.elevated,
    borderRadius: 4,
    height: 10,
  },
  skeletonLineShort: {
    height: 8,
    marginTop: 7,
    width: "46%",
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
  footer: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 20,
  },
  footerError: {
    color: colors.danger,
    fontSize: 13,
    textAlign: "center",
  },
  linkBtn: {
    padding: 4,
  },
  linkText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  endText: {
    color: colors.faint,
    fontSize: 11.5,
    letterSpacing: 0.3,
    paddingVertical: 22,
    textAlign: "center",
  },
});
