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
  getArtist,
  getCoverArtUrls,
  type ArtistDetail,
  type ServerCredentials,
} from "../api/client";
import { AlbumCard } from "../components/AlbumCard";
import { ArtistAvatar } from "../components/ArtistAvatar";
import type { LibraryStackParamList } from "../navigation/types";
import { colors, layout } from "../theme";

type Props = {
  artistId: string;
  artistName: string;
  credentials: ServerCredentials;
};

const GRID_GAP = 14;
const AVATAR_SIZE = 104;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Could not load this artist.";
}

type SkeletonArtistProps = {
  avatarSize: number;
  cardSize: number;
};

function SkeletonArtist({ avatarSize, cardSize }: SkeletonArtistProps) {
  return (
    <View style={styles.skeleton}>
      <View
        style={[
          styles.skeletonAvatar,
          { height: avatarSize, width: avatarSize },
        ]}
      />
      <View style={[styles.skeletonLine, styles.skeletonName]} />
      <View style={[styles.skeletonLine, styles.skeletonCount]} />
      <View style={styles.skeletonGrid}>
        {Array.from({ length: 4 }, (_, index) => (
          <View key={index} style={{ width: cardSize }}>
            <View
              style={[
                styles.skeletonArt,
                { height: cardSize, width: cardSize },
              ]}
            />
            <View style={[styles.skeletonLine, styles.skeletonAlbumName]} />
          </View>
        ))}
      </View>
    </View>
  );
}

export function ArtistScreen({ artistId, artistName, credentials }: Props) {
  const navigation =
    useNavigation<NativeStackNavigationProp<LibraryStackParamList>>();
  const { width } = useWindowDimensions();
  const cardSize = Math.max(0, (width - layout.gutter * 2 - GRID_GAP) / 2);
  const [artist, setArtist] = useState<ArtistDetail | null>(null);
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});
  const [artistCoverUrl, setArtistCoverUrl] = useState<string | undefined>();
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setInitialLoading(true);
    setError(null);

    async function load() {
      try {
        const detail = await getArtist(credentials, artistId);
        const coverIds = detail.albums.flatMap((album) =>
          album.coverArt ? [album.coverArt] : [],
        );
        const [covers, artistCovers] = await Promise.all([
          getCoverArtUrls(credentials, coverIds, 400),
          detail.coverArt
            ? getCoverArtUrls(credentials, [detail.coverArt], 300)
            : Promise.resolve<Record<string, string>>({}),
        ]);
        if (!active) {
          return;
        }

        setArtist(detail);
        setCoverUrls(covers);
        setArtistCoverUrl(
          detail.coverArt ? artistCovers[detail.coverArt] : undefined,
        );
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
  }, [artistId, credentials, reloadKey]);

  const albumCount = artist?.albums.length ?? 0;

  return (
    <SafeAreaView edges={["top"]} style={styles.safe}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Back to artists"
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Ionicons color={colors.text} name="chevron-back" size={22} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>Artist</Text>
          <Text numberOfLines={1} style={styles.headerTitle}>
            {artist?.name ?? artistName}
          </Text>
        </View>
      </View>

      {initialLoading ? (
        <SkeletonArtist avatarSize={AVATAR_SIZE} cardSize={cardSize} />
      ) : null}

      {!initialLoading && error ? (
        <View style={styles.center}>
          <View style={styles.stateIcon}>
            <Ionicons color={colors.muted} name="cloud-offline-outline" size={22} />
          </View>
          <Text style={styles.stateTitle}>Could not load this artist</Text>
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

      {!initialLoading && !error && artist ? (
        <FlatList
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.listContent}
          data={artist.albums}
          keyExtractor={(album) => album.id}
          ListHeaderComponent={
            <View style={styles.hero}>
              <ArtistAvatar
                name={artist.name}
                size={AVATAR_SIZE}
                uri={artistCoverUrl}
              />
              <Text style={styles.name}>{artist.name}</Text>
              <Text style={styles.meta}>
                {albumCount === 1 ? "1 album" : `${albumCount} albums`}
              </Text>
              <View style={styles.sectionRow}>
                <Text style={styles.sectionLabel}>Albums</Text>
                <Text style={styles.sectionCount}>{albumCount}</Text>
              </View>
            </View>
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>No albums for this artist.</Text>
          }
          numColumns={2}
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
    paddingHorizontal: layout.gutter,
  },
  gridRow: {
    gap: GRID_GAP,
  },
  hero: {
    alignItems: "center",
    paddingBottom: 6,
    paddingTop: 4,
  },
  name: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: -0.5,
    marginTop: 16,
    textAlign: "center",
  },
  meta: {
    color: colors.faint,
    fontSize: 12,
    marginTop: 5,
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
  emptyText: {
    color: colors.muted,
    fontSize: 13,
    paddingVertical: 20,
    textAlign: "center",
  },
  skeleton: {
    alignItems: "center",
    paddingHorizontal: layout.gutter,
    paddingTop: 8,
  },
  skeletonAvatar: {
    backgroundColor: colors.elevated,
    borderRadius: 999,
  },
  skeletonLine: {
    backgroundColor: colors.elevated,
    borderRadius: 4,
    height: 10,
  },
  skeletonName: {
    height: 14,
    marginTop: 18,
    width: "44%",
  },
  skeletonCount: {
    height: 8,
    marginTop: 10,
    width: "22%",
  },
  skeletonGrid: {
    alignSelf: "stretch",
    columnGap: GRID_GAP,
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 30,
    rowGap: 18,
  },
  skeletonArt: {
    backgroundColor: colors.elevated,
    borderRadius: 12,
  },
  skeletonAlbumName: {
    height: 9,
    marginTop: 10,
    width: "74%",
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
