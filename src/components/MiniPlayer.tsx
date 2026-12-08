import Ionicons from "@expo/vector-icons/Ionicons";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { CoverArt } from "./CoverArt";
import { usePlayback } from "../playback/PlaybackProvider";
import { colors, shadow } from "../theme";

type Props = {
  onOpen: () => void;
};

export function MiniPlayer({ onOpen }: Props) {
  const {
    currentArtworkUrl,
    currentTrack,
    duration,
    isLoading,
    isPlaying,
    next,
    position,
    togglePlayPause,
  } = usePlayback();

  if (!currentTrack) {
    return null;
  }

  const progress =
    duration > 0 ? Math.min(Math.max(position / duration, 0), 1) : 0;

  return (
    <View style={styles.wrap}>
      <View style={styles.card}>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
        <View style={styles.content}>
          <Pressable
            accessibilityLabel="Open full player"
            accessibilityRole="button"
            onPress={onOpen}
            style={({ pressed }) => [styles.info, pressed && styles.pressed]}
          >
            <CoverArt radius={9} size={40} uri={currentArtworkUrl} />
            <View style={styles.text}>
              <Text numberOfLines={1} style={styles.title}>
                {currentTrack.title}
              </Text>
              <Text numberOfLines={1} style={styles.artist}>
                {currentTrack.artist ?? "Unknown artist"}
              </Text>
            </View>
          </Pressable>

          {isLoading ? (
            <View style={styles.control}>
              <ActivityIndicator color={colors.text} size="small" />
            </View>
          ) : (
            <Pressable
              accessibilityLabel={isPlaying ? "Pause" : "Play"}
              accessibilityRole="button"
              hitSlop={10}
              onPress={togglePlayPause}
              style={({ pressed }) => [styles.control, pressed && styles.controlPressed]}
            >
              <Ionicons
                color={colors.text}
                name={isPlaying ? "pause" : "play"}
                size={22}
              />
            </Pressable>
          )}

          <Pressable
            accessibilityLabel="Next track"
            accessibilityRole="button"
            hitSlop={10}
            onPress={next}
            style={({ pressed }) => [styles.control, pressed && styles.controlPressed]}
          >
            <Ionicons color={colors.textSoft} name="play-skip-forward" size={19} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 8,
  },
  card: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    ...shadow.soft,
  },
  track: {
    backgroundColor: colors.highlight,
    height: 2.5,
  },
  fill: {
    backgroundColor: colors.accent,
    height: 2.5,
  },
  content: {
    alignItems: "center",
    flexDirection: "row",
    paddingLeft: 8,
    paddingRight: 2,
    paddingVertical: 7,
  },
  info: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 10,
    borderRadius: 10,
    padding: 2,
  },
  pressed: {
    opacity: 0.72,
  },
  text: {
    flex: 1,
    gap: 1,
  },
  title: {
    color: colors.text,
    fontSize: 13.5,
    fontWeight: "600",
  },
  artist: {
    color: colors.muted,
    fontSize: 11.5,
  },
  control: {
    alignItems: "center",
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  controlPressed: {
    opacity: 0.6,
  },
});
