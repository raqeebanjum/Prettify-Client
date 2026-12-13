import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useState, type ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getAlbumsPage,
  getArtists,
  getCoverArtUrls,
  getTracksPage,
  type ServerCredentials,
} from "../api/client";
import { ArtistAvatar } from "../components/ArtistAvatar";
import { CoverArt } from "../components/CoverArt";
import type { LibraryStackParamList } from "../navigation/types";
import { colors, fonts, layout } from "../theme";

type Props = {
  credentials: ServerCredentials;
};

type ArtistPreview = {
  name: string;
  url?: string;
};

const MOSAIC_SIZE = 88;
const MOSAIC_GAP = 2;
const MOSAIC_TILE = (MOSAIC_SIZE - MOSAIC_GAP) / 2;

function CoverMosaic({ urls }: { urls: string[] }) {
  if (urls.length === 0) {
    return (
      <View style={[styles.mosaic, styles.mosaicEmpty]}>
        <Ionicons
          color={colors.faint}
          name="musical-notes-outline"
          size={26}
        />
      </View>
    );
  }

  const tiles = Array.from({ length: 4 }, (_, index) => urls[index]);

  return (
    <View style={styles.mosaic}>
      {tiles.map((uri, index) => (
        <CoverArt key={index} radius={4} size={MOSAIC_TILE} uri={uri} />
      ))}
    </View>
  );
}

function ArtistMosaic({ artists }: { artists: ArtistPreview[] }) {
  if (artists.length === 0) {
    return (
      <View style={[styles.mosaic, styles.mosaicEmpty]}>
        <Ionicons color={colors.faint} name="people-outline" size={26} />
      </View>
    );
  }

  const tiles = Array.from({ length: 4 }, (_, index) => artists[index]);

  return (
    <View style={styles.mosaic}>
      {tiles.map((artist, index) =>
        artist ? (
          <ArtistAvatar
            key={index}
            name={artist.name}
            size={MOSAIC_TILE}
            uri={artist.url}
          />
        ) : (
          <View key={index} style={styles.artistPlaceholder} />
        ),
      )}
    </View>
  );
}

type DestinationRowProps = {
  artwork: ReactNode;
  onPress: () => void;
  title: string;
};

function DestinationRow({ artwork, onPress, title }: DestinationRowProps) {
  return (
    <Pressable
      accessibilityLabel={`Open ${title}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      {artwork}
      <Text style={styles.rowTitle}>{title}</Text>
      <Ionicons color={colors.faint} name="chevron-forward" size={16} />
    </Pressable>
  );
}

function serverLabel(serverUrl: string): string {
  return serverUrl.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

export function LibraryScreen({ credentials }: Props) {
  const navigation =
    useNavigation<NativeStackNavigationProp<LibraryStackParamList>>();
  const [trackCovers, setTrackCovers] = useState<string[]>([]);
  const [albumCovers, setAlbumCovers] = useState<string[]>([]);
  const [artistPreviews, setArtistPreviews] = useState<ArtistPreview[]>([]);

  useEffect(() => {
    let active = true;

    Promise.all([
      getTracksPage(credentials, 0, 12),
      getAlbumsPage(credentials, 0, 4),
      getArtists(credentials),
    ])
      .then(async ([tracks, albums, artistSections]) => {
        const trackIds = tracks
          .flatMap((track) => (track.coverArt ? [track.coverArt] : []))
          .slice(0, 4);
        const albumIds = albums
          .flatMap((album) => (album.coverArt ? [album.coverArt] : []))
          .slice(0, 4);
        const artists = artistSections
          .flatMap((section) => section.artists)
          .slice(0, 4);
        const artistIds = artists.flatMap((artist) =>
          artist.coverArt ? [artist.coverArt] : [],
        );

        const [trackUrls, albumUrls, artistUrls] = await Promise.all([
          getCoverArtUrls(credentials, trackIds, 200),
          getCoverArtUrls(credentials, albumIds, 200),
          getCoverArtUrls(credentials, artistIds, 200),
        ]);
        if (!active) {
          return;
        }

        setTrackCovers(trackIds.map((id) => trackUrls[id]).filter(Boolean));
        setAlbumCovers(albumIds.map((id) => albumUrls[id]).filter(Boolean));
        setArtistPreviews(
          artists.map((artist) => ({
            name: artist.name,
            url: artist.coverArt ? artistUrls[artist.coverArt] : undefined,
          })),
        );
      })
      .catch(() => {
        // The icon fallbacks are fine when previews cannot be loaded.
      });

    return () => {
      active = false;
    };
  }, [credentials]);

  return (
    <SafeAreaView edges={["top"]} style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text accessibilityRole="header" style={styles.title}>
                Library
              </Text>
              <View style={styles.serverRow}>
                <View style={styles.statusDot} />
                <Text numberOfLines={1} style={styles.serverText}>
                  {serverLabel(credentials.serverUrl)}
                </Text>
              </View>
            </View>
            <Pressable
              accessibilityLabel="Open settings"
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => navigation.navigate("Settings")}
              style={({ pressed }) => [
                styles.settings,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                color={colors.textSoft}
                name="settings-outline"
                size={18}
              />
            </Pressable>
          </View>

          <View style={styles.destinations}>
            <DestinationRow
              artwork={<CoverMosaic urls={trackCovers} />}
              onPress={() => navigation.navigate("AllTracks")}
              title="All Tracks"
            />
            <DestinationRow
              artwork={<CoverMosaic urls={albumCovers} />}
              onPress={() => navigation.navigate("Albums")}
              title="Albums"
            />
            <DestinationRow
              artwork={<ArtistMosaic artists={artistPreviews} />}
              onPress={() => navigation.navigate("Artists")}
              title="Artists"
            />
          </View>
        </View>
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
    alignSelf: "center",
    maxWidth: layout.maxContent,
    width: "100%",
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 16,
    paddingBottom: 28,
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  headerText: {
    flex: 1,
    gap: 8,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 44,
    letterSpacing: -0.6,
    lineHeight: 50,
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
    fontSize: 12,
    fontWeight: "500",
    letterSpacing: 0.1,
  },
  settings: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 999,
    height: 38,
    justifyContent: "center",
    marginTop: 6,
    width: 38,
  },
  pressed: {
    opacity: 0.6,
  },
  destinations: {
    gap: 2,
    paddingHorizontal: 12,
  },
  row: {
    alignItems: "center",
    borderRadius: 18,
    flexDirection: "row",
    gap: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  rowPressed: {
    backgroundColor: colors.surface,
  },
  rowTitle: {
    color: colors.text,
    flex: 1,
    fontSize: 19,
    fontWeight: "600",
    letterSpacing: -0.2,
  },
  mosaic: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: MOSAIC_GAP,
    height: MOSAIC_SIZE,
    width: MOSAIC_SIZE,
  },
  mosaicEmpty: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 14,
    justifyContent: "center",
  },
  artistPlaceholder: {
    backgroundColor: colors.surface,
    borderRadius: 999,
    height: MOSAIC_TILE,
    width: MOSAIC_TILE,
  },
});
