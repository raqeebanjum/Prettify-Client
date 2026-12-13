import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { TrackLyrics } from "../api/client";
import { activeLyricIndex } from "../lyrics";
import { colors } from "../theme";

type Props = {
  lyrics: TrackLyrics;
  onPress: () => void;
  position: number;
};

export function LyricsPreview({ lyrics, onPress, position }: Props) {
  if (lyrics.lines.length === 0) {
    return null;
  }

  const index = lyrics.synced ? activeLyricIndex(lyrics.lines, position) : 0;
  const current = index >= 0 ? lyrics.lines[index] : undefined;
  const next = index >= 0 ? lyrics.lines[index + 1] : undefined;

  return (
    <Pressable
      accessibilityLabel="Open full lyrics"
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.current}>
          {current?.value ?? " "}
        </Text>
        <Text numberOfLines={1} style={styles.next}>
          {next?.value ?? " "}
        </Text>
      </View>
      <Ionicons color={colors.faint} name="expand-outline" size={15} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 14,
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pressed: {
    opacity: 0.7,
  },
  text: {
    flex: 1,
    gap: 3,
  },
  current: {
    color: colors.textSoft,
    fontSize: 14,
    fontWeight: "500",
  },
  next: {
    color: colors.faint,
    fontSize: 12.5,
  },
});
