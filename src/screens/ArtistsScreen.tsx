import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import {
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getArtists,
  getCoverArtUrls,
  type Artist,
  type ServerCredentials,
} from "../api/client";
import { ArtistAvatar } from "../components/ArtistAvatar";
import type { LibraryStackParamList } from "../navigation/types";
import { colors, layout } from "../theme";

type Props = {
  credentials: ServerCredentials;
};

type ArtistListSection = {
  name: string;
  data: Artist[];
};

const AVATAR_SIZE = 52;
const SKELETON_ROWS = 8;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Could not load your artists.";
}

function artistMeta(artist: Artist): string {
  if (artist.albumCount === undefined) {
    return "Artist";
  }
  return artist.albumCount === 1 ? "1 album" : `${artist.albumCount} albums`;
}

type ArtistRowProps = {
  artist: Artist;
  artworkUrl?: string;
  onPress: () => void;
};

function ArtistRow({ artist, artworkUrl, onPress }: ArtistRowProps) {
  return (
    <Pressable
      accessibilityLabel={`Open ${artist.name}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <ArtistAvatar name={artist.name} size={AVATAR_SIZE} uri={artworkUrl} />
      <View style={styles.rowText}>
        <Text numberOfLines={1} style={styles.name}>
          {artist.name}
        </Text>
        <Text style={styles.meta}>{artistMeta(artist)}</Text>
      </View>
      <Ionicons color={colors.faint} name="chevron-forward" size={18} />
    </Pressable>
  );
}

function SkeletonRows() {
  return (
    <View style={styles.skeletonList}>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <View key={index} style={styles.skeletonRow}>
          <View style={styles.skeletonAvatar} />
          <View style={styles.skeletonText}>
            <View style={[styles.skeletonLine, { width: "52%" }]} />
            <View style={[styles.skeletonLine, styles.skeletonLineShort]} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function ArtistsScreen({ credentials }: Props) {
  const navigation =
    useNavigation<NativeStackNavigationProp<LibraryStackParamList>>();
  const [sections, setSections] = useState<ArtistListSection[]>([]);
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setInitialLoading(true);
    setError(null);

    async function load() {
      try {
        const data = await getArtists(credentials);
        const covers = await getCoverArtUrls(
          credentials,
          data.flatMap((section) =>
            section.artists.flatMap((artist) =>
              artist.coverArt ? [artist.coverArt] : [],
            ),
          ),
          200,
        );
        if (!active) {
          return;
        }

        setSections(
          data.map((section) => ({
            name: section.name,
            data: section.artists,
          })),
        );
        setCoverUrls(covers);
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
  }, [credentials, reloadKey]);

  const total = sections.reduce(
    (sum, section) => sum + section.data.length,
    0,
  );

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
          <Text style={styles.title}>Artists</Text>
        </View>
        {!initialLoading && total > 0 ? (
          <View style={styles.countPill}>
            <Text style={styles.countText}>{total}</Text>
          </View>
        ) : null}
      </View>

      {initialLoading ? <SkeletonRows /> : null}

      {!initialLoading && error && sections.length === 0 ? (
        <View style={styles.center}>
          <View style={styles.stateIcon}>
            <Ionicons color={colors.muted} name="cloud-offline-outline" size={22} />
          </View>
          <Text style={styles.stateTitle}>Could not load your artists</Text>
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

      {!initialLoading && sections.length > 0 ? (
        <SectionList
          contentContainerStyle={styles.listContent}
          keyExtractor={(artist) => artist.id}
          renderItem={({ item }) => (
            <ArtistRow
              artist={item}
              artworkUrl={item.coverArt ? coverUrls[item.coverArt] : undefined}
              onPress={() =>
                navigation.navigate("Artist", {
                  artistId: item.id,
                  artistName: item.name,
                })
              }
            />
          )}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Text accessibilityRole="header" style={styles.sectionLetter}>
                {section.name}
              </Text>
            </View>
          )}
          sections={sections}
          stickySectionHeadersEnabled
        />
      ) : null}

      {!initialLoading && !error && sections.length === 0 ? (
        <View style={styles.center}>
          <View style={styles.stateIcon}>
            <Ionicons color={colors.muted} name="people-outline" size={22} />
          </View>
          <Text style={styles.stateTitle}>No artists yet</Text>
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
  },
  sectionHeader: {
    backgroundColor: colors.background,
    paddingBottom: 6,
    paddingHorizontal: layout.gutter,
    paddingTop: 14,
  },
  sectionLetter: {
    color: colors.faint,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  row: {
    alignItems: "center",
    borderRadius: 12,
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: layout.gutter,
    paddingVertical: 7,
  },
  rowPressed: {
    backgroundColor: colors.surface,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: colors.text,
    fontSize: 15.5,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
  meta: {
    color: colors.muted,
    fontSize: 12.5,
  },
  skeletonList: {
    gap: 6,
    paddingHorizontal: layout.gutter,
    paddingTop: 4,
  },
  skeletonRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    paddingVertical: 7,
  },
  skeletonAvatar: {
    backgroundColor: colors.elevated,
    borderRadius: 999,
    height: AVATAR_SIZE,
    width: AVATAR_SIZE,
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
    width: "30%",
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
