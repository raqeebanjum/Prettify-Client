import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { ServerCredentials } from "../api/client";
import type { LibraryStackParamList } from "../navigation/types";
import {
  QUALITY_OPTIONS,
  type PlaybackQuality,
} from "../quality";
import { loadPlaybackQuality, savePlaybackQuality } from "../storage/settings";
import { colors, layout } from "../theme";

type Props = {
  credentials: ServerCredentials;
  onChangeServer: () => Promise<void>;
};

function serverLabel(serverUrl: string): string {
  return serverUrl.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

export function SettingsScreen({ credentials, onChangeServer }: Props) {
  const navigation =
    useNavigation<NativeStackNavigationProp<LibraryStackParamList>>();
  const [quality, setQuality] = useState<PlaybackQuality>("original");

  useEffect(() => {
    let active = true;
    loadPlaybackQuality().then((saved) => {
      if (active) {
        setQuality(saved);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function chooseQuality(next: PlaybackQuality) {
    setQuality(next);
    try {
      await savePlaybackQuality(next);
    } catch {
      Alert.alert(
        "Could not save setting",
        "The quality choice will apply until the app closes.",
      );
    }
  }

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
          <Text style={styles.eyebrow}>Preferences</Text>
          <Text style={styles.title}>Settings</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionLabel}>Playback quality</Text>
        <View style={styles.panel}>
          {QUALITY_OPTIONS.map((option, index) => {
            const selected = option.value === quality;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => {
                  void chooseQuality(option.value);
                }}
                style={({ pressed }) => [
                  styles.row,
                  index > 0 && styles.rowDivider,
                  selected && styles.rowSelected,
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[styles.radio, selected && styles.radioSelected]}
                >
                  {selected ? <View style={styles.radioDot} /> : null}
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>{option.label}</Text>
                  <Text style={styles.rowSub}>{option.description}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.note}>
          Applies to the next track you play. The server transcodes only when
          the source is above the chosen bitrate.
        </Text>

        <Text style={styles.sectionLabel}>Server</Text>
        <View style={styles.panel}>
          <View style={styles.serverRow}>
            <View style={styles.statusDot} />
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Connected</Text>
              <Text numberOfLines={1} style={styles.rowSub}>
                {serverLabel(credentials.serverUrl)}
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={confirmChangeServer}
            style={({ pressed }) => [
              styles.row,
              styles.rowDivider,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons color={colors.danger} name="swap-horizontal" size={19} />
            <Text style={styles.dangerText}>Change server</Text>
            <Ionicons
              color={colors.faint}
              name="chevron-forward"
              size={17}
              style={styles.rowChevron}
            />
          </Pressable>
        </View>

        <Text style={styles.footer}>Prettify for iOS</Text>
      </ScrollView>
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
    paddingBottom: 16,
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
  content: {
    paddingBottom: 32,
    paddingHorizontal: layout.gutter,
  },
  sectionLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
    marginBottom: 10,
    marginTop: 20,
    textTransform: "uppercase",
  },
  panel: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  rowDivider: {
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowSelected: {
    backgroundColor: colors.surfaceRaised,
  },
  radio: {
    alignItems: "center",
    borderColor: colors.borderStrong,
    borderRadius: 999,
    borderWidth: 1.5,
    height: 20,
    justifyContent: "center",
    width: 20,
  },
  radioSelected: {
    borderColor: colors.accent,
  },
  radioDot: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    height: 10,
    width: 10,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    color: colors.text,
    fontSize: 14.5,
    fontWeight: "600",
  },
  rowSub: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
  },
  note: {
    color: colors.faint,
    fontSize: 11.5,
    lineHeight: 17,
    marginTop: 10,
  },
  serverRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  statusDot: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    height: 8,
    marginHorizontal: 6,
    width: 8,
  },
  dangerText: {
    color: colors.danger,
    flex: 1,
    fontSize: 14.5,
    fontWeight: "600",
  },
  rowChevron: {
    marginLeft: "auto",
  },
  footer: {
    color: colors.faint,
    fontSize: 11,
    marginTop: 28,
    textAlign: "center",
  },
});
