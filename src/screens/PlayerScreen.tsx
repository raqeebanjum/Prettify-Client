import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CoverArt } from "../components/CoverArt";
import { formatTime } from "../formatTime";
import type { RootStackParamList } from "../navigation/types";
import { usePlayback } from "../playback/PlaybackProvider";
import { colors, shadow } from "../theme";

export function PlayerScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const {
    contextName,
    currentArtworkUrl,
    currentTrack,
    duration,
    isLoading,
    isPlaying,
    next,
    position,
    previous,
    seekTo,
    togglePlayPause,
  } = usePlayback();
  const [progressWidth, setProgressWidth] = useState(0);

  const artworkSize = Math.min(width - 64, height * 0.4, 340);
  const progress =
    duration > 0 ? Math.min(Math.max(position / duration, 0), 1) : 0;

  return (
    <View
      style={[
        styles.root,
        {
          paddingBottom: insets.bottom + 16,
          paddingTop: insets.top + 8,
        },
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          styles.glow,
          {
            height: artworkSize * 1.05,
            width: artworkSize * 1.05,
          },
        ]}
      />

      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Close player"
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        >
          <Ionicons color={colors.text} name="chevron-down" size={22} />
        </Pressable>
        <Text style={styles.eyebrow}>Now playing</Text>
        <View style={styles.headerSpacer} />
      </View>

      {currentTrack ? (
        <>
          <View style={styles.artWrap}>
            <CoverArt radius={16} size={artworkSize} uri={currentArtworkUrl} />
          </View>

          <View style={styles.info}>
            <Text numberOfLines={2} style={styles.title}>
              {currentTrack.title}
            </Text>
            <Text numberOfLines={1} style={styles.artist}>
              {currentTrack.artist ?? "Unknown artist"}
            </Text>
            {currentTrack.album ? (
              <Text numberOfLines={1} style={styles.album}>
                {currentTrack.album}
              </Text>
            ) : null}
          </View>

          <View style={styles.progressArea}>
            <Pressable
              accessibilityLabel="Seek in track"
              accessibilityRole="adjustable"
              onLayout={(event) =>
                setProgressWidth(event.nativeEvent.layout.width)
              }
              onPress={(event) => {
                if (progressWidth > 0 && duration > 0) {
                  seekTo(
                    (event.nativeEvent.locationX / progressWidth) * duration,
                  );
                }
              }}
              style={styles.seek}
            >
              <View style={styles.track}>
                <View
                  style={[styles.fill, { width: `${progress * 100}%` }]}
                />
              </View>
              <View
                style={[
                  styles.thumb,
                  {
                    left: `${progress * 100}%`,
                    opacity: progress > 0 ? 1 : 0,
                  },
                ]}
              />
            </Pressable>

            <View style={styles.times}>
              <Text style={styles.time}>{formatTime(position)}</Text>
              <Text style={styles.time}>{formatTime(duration)}</Text>
            </View>
          </View>

          <View style={styles.controls}>
            <Pressable
              accessibilityLabel="Previous track"
              accessibilityRole="button"
              hitSlop={10}
              onPress={previous}
              style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
            >
              <Ionicons color={colors.text} name="play-skip-back" size={30} />
            </Pressable>

            <Pressable
              accessibilityLabel={isPlaying ? "Pause" : "Play"}
              accessibilityRole="button"
              onPress={togglePlayPause}
              style={({ pressed }) => [styles.play, pressed && styles.playPressed]}
            >
              {isLoading ? (
                <ActivityIndicator color={colors.accentInk} />
              ) : (
                <Ionicons
                  color={colors.accentInk}
                  name={isPlaying ? "pause" : "play"}
                  size={32}
                  style={{ marginLeft: isPlaying ? 0 : 3 }}
                />
              )}
            </Pressable>

            <Pressable
              accessibilityLabel="Next track"
              accessibilityRole="button"
              hitSlop={10}
              onPress={next}
              style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
            >
              <Ionicons color={colors.text} name="play-skip-forward" size={30} />
            </Pressable>
          </View>

          <Text numberOfLines={1} style={styles.context}>
            Playing from {contextName}
          </Text>
        </>
      ) : (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIcon}>
            <Ionicons color={colors.muted} name="musical-notes-outline" size={24} />
          </View>
          <Text style={styles.emptyTitle}>Nothing is playing</Text>
          <Text style={styles.emptyText}>
            Pick a song from your library to start playback.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: colors.background,
    flex: 1,
    paddingHorizontal: 24,
  },
  glow: {
    alignSelf: "center",
    backgroundColor: colors.accent,
    borderRadius: 999,
    opacity: 0.07,
    position: "absolute",
    top: 150,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    height: 44,
    justifyContent: "space-between",
  },
  close: {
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
    opacity: 0.6,
  },
  headerSpacer: {
    width: 36,
  },
  eyebrow: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.6,
    textTransform: "uppercase",
  },
  artWrap: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    minHeight: 0,
    paddingVertical: 18,
  },
  info: {
    gap: 3,
  },
  title: {
    color: colors.text,
    fontSize: 25,
    fontWeight: "700",
    letterSpacing: -0.6,
    lineHeight: 30,
  },
  artist: {
    color: colors.textSoft,
    fontSize: 15,
    fontWeight: "500",
  },
  album: {
    color: colors.faint,
    fontSize: 12,
    marginTop: 1,
  },
  progressArea: {
    marginTop: 20,
  },
  seek: {
    height: 26,
    justifyContent: "center",
  },
  track: {
    backgroundColor: colors.highlight,
    borderRadius: 2,
    height: 4,
    overflow: "hidden",
  },
  fill: {
    backgroundColor: colors.accent,
    borderRadius: 2,
    height: 4,
  },
  thumb: {
    backgroundColor: colors.text,
    borderRadius: 999,
    height: 10,
    marginLeft: -5,
    marginTop: -7,
    width: 10,
  },
  times: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 2,
  },
  time: {
    color: colors.faint,
    fontSize: 11,
    fontVariant: ["tabular-nums"],
  },
  controls: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 16,
  },
  skip: {
    alignItems: "center",
    height: 52,
    justifyContent: "center",
    width: 52,
  },
  play: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: 999,
    height: 68,
    justifyContent: "center",
    marginHorizontal: 22,
    width: 68,
    ...shadow.glow,
  },
  playPressed: {
    transform: [{ scale: 0.97 }],
  },
  context: {
    color: colors.faint,
    fontSize: 11,
    marginTop: 16,
    textAlign: "center",
  },
  emptyWrap: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    gap: 4,
  },
  emptyIcon: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    height: 56,
    justifyContent: "center",
    marginBottom: 12,
    width: 56,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "700",
  },
  emptyText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
    maxWidth: 240,
    textAlign: "center",
  },
});
