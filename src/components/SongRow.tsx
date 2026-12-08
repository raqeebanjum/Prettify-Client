import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Track } from "../api/client";
import { formatTime } from "../formatTime";
import { colors } from "../theme";
import { CoverArt } from "./CoverArt";

type Props = {
  active: boolean;
  artworkUrl?: string;
  onPress: () => void;
  track: Track;
};

export function SongRow({ active, artworkUrl, onPress, track }: Props) {
  return (
    <Pressable
      accessibilityLabel={`Play ${track.title} by ${track.artist ?? "unknown artist"}`}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <CoverArt radius={9} size={52} uri={artworkUrl} />
      <View style={styles.text}>
        <Text
          numberOfLines={1}
          style={[styles.title, active && styles.titleActive]}
        >
          {track.title}
        </Text>
        <Text numberOfLines={1} style={styles.artist}>
          {track.artist ?? "Unknown artist"}
        </Text>
      </View>
      {active ? (
        <View accessibilityElementsHidden style={styles.bars}>
          <View style={[styles.bar, { height: 7 }]} />
          <View style={[styles.bar, { height: 13 }]} />
          <View style={[styles.bar, { height: 9 }]} />
        </View>
      ) : null}
      <Text style={[styles.duration, active && styles.durationActive]}>
        {formatTime(track.duration)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 7,
    borderRadius: 12,
  },
  pressed: {
    backgroundColor: colors.surface,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: colors.text,
    fontSize: 15.5,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
  titleActive: {
    color: colors.accent,
  },
  artist: {
    color: colors.muted,
    fontSize: 12.5,
  },
  bars: {
    alignItems: "flex-end",
    flexDirection: "row",
    gap: 2,
    height: 14,
    paddingHorizontal: 2,
  },
  bar: {
    backgroundColor: colors.accent,
    borderRadius: 1,
    width: 2.5,
  },
  duration: {
    color: colors.faint,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  durationActive: {
    color: colors.accent,
  },
});
