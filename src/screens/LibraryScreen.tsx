import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getCoverArtUrls,
  getTracksPage,
  type ServerCredentials,
} from "../api/client";
import { CoverArt } from "../components/CoverArt";
import type { LibraryStackParamList } from "../navigation/types";
import { colors, layout, shadow } from "../theme";

type Props = {
  credentials: ServerCredentials;
  onChangeServer: () => Promise<void>;
};

function serverLabel(serverUrl: string): string {
  return serverUrl.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

export function LibraryScreen({ credentials, onChangeServer }: Props) {
  const navigation =
    useNavigation<NativeStackNavigationProp<LibraryStackParamList>>();
  const [covers, setCovers] = useState<string[]>([]);

  useEffect(() => {
    let active = true;

    getTracksPage(credentials, 0, 12)
      .then(async (tracks) => {
        const ids = tracks
          .flatMap((track) => (track.coverArt ? [track.coverArt] : []))
          .slice(0, 4);
        if (ids.length === 0) {
          return;
        }
        const urls = await getCoverArtUrls(credentials, ids, 200);
        if (active) {
          setCovers(ids.map((id) => urls[id]).filter(Boolean));
        }
      })
      .catch(() => {
        // The icon fallback is fine when the preview cannot be loaded.
      });

    return () => {
      active = false;
    };
  }, [credentials]);

  function confirmChangeServer() {
    Alert.alert(
      "Change server",
      "This removes the saved login from this phone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Change",
          style: "destructive",
          onPress: () => {
            void onChangeServer();
          },
        },
      ],
    );
  }

  const tiles = Array.from({ length: 4 }, (_, index) => covers[index]);

  return (
    <SafeAreaView edges={["top"]} style={styles.safe}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>Collection</Text>
          <Text style={styles.title}>Your Library</Text>
        </View>
        <Pressable
          accessibilityLabel="Change server"
          accessibilityRole="button"
          hitSlop={8}
          onPress={confirmChangeServer}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Ionicons color={colors.textSoft} name="settings-outline" size={20} />
        </Pressable>
      </View>

      <View style={styles.body}>
        <Text style={styles.sectionLabel}>Playlists</Text>

        <Pressable
          accessibilityLabel="Open All Tracks"
          accessibilityRole="button"
          onPress={() => navigation.navigate("AllTracks")}
          style={({ pressed }) => [styles.hero, pressed && styles.heroPressed]}
        >
          <View style={styles.mosaic}>
            {covers.length > 0 ? (
              tiles.map((uri, index) => (
                <CoverArt key={index} radius={6} size={50} uri={uri} />
              ))
            ) : (
              <CoverArt radius={6} size={102} />
            )}
          </View>
          <View style={styles.heroText}>
            <Text style={styles.heroTitle}>All Tracks</Text>
            <Text style={styles.heroSub}>Every song on your server</Text>
          </View>
          <View style={styles.chevron}>
            <Ionicons color={colors.textSoft} name="chevron-forward" size={18} />
          </View>
        </Pressable>

        <Text style={styles.sectionLabel}>Connected</Text>
        <View style={styles.serverRow}>
          <View style={styles.statusDot} />
          <Text numberOfLines={1} style={styles.serverText}>
            {serverLabel(credentials.serverUrl)}
          </Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={confirmChangeServer}
          >
            <Text style={styles.change}>Change</Text>
          </Pressable>
        </View>
      </View>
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
    justifyContent: "space-between",
    paddingHorizontal: layout.gutter,
    paddingBottom: 18,
    paddingTop: 10,
  },
  headerText: {
    gap: 6,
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
  iconButton: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  pressed: {
    opacity: 0.6,
  },
  body: {
    paddingHorizontal: layout.gutter,
  },
  sectionLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
    marginBottom: 10,
    marginTop: 24,
    textTransform: "uppercase",
  },
  hero: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 16,
    padding: 14,
    ...shadow.soft,
  },
  heroPressed: {
    backgroundColor: colors.elevated,
  },
  mosaic: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 2,
    height: 102,
    width: 102,
  },
  heroText: {
    flex: 1,
    gap: 4,
  },
  heroTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  heroSub: {
    color: colors.muted,
    fontSize: 13,
  },
  chevron: {
    alignItems: "center",
    backgroundColor: colors.surfaceRaised,
    borderRadius: 999,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  serverRow: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  statusDot: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    height: 7,
    width: 7,
  },
  serverText: {
    color: colors.textSoft,
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
  },
  change: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "700",
  },
});
