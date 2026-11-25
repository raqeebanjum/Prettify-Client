import Ionicons from "@expo/vector-icons/Ionicons";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { CoverArt } from "./CoverArt";
import { usePlayback } from "../playback/PlaybackProvider";
import { colors } from "../theme";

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
    <View style={{ backgroundColor: colors.elevated }}>
      <View style={{ backgroundColor: colors.border, height: 2 }}>
        <View
          style={{
            backgroundColor: colors.accent,
            height: 2,
            width: `${progress * 100}%`,
          }}
        />
      </View>
      <View
        style={{
          alignItems: "center",
          flexDirection: "row",
          height: 58,
          paddingLeft: 12,
          paddingRight: 4,
        }}
      >
        <Pressable
          accessibilityLabel="Open full player"
          accessibilityRole="button"
          onPress={onOpen}
          style={({ pressed }) => ({
            alignItems: "center",
            flex: 1,
            flexDirection: "row",
            gap: 10,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <CoverArt uri={currentArtworkUrl} size={42} radius={6} />
          <View style={{ flex: 1 }}>
            <Text
              numberOfLines={1}
              style={{ color: colors.text, fontSize: 14, fontWeight: "600" }}
            >
              {currentTrack.title}
            </Text>
            <Text
              numberOfLines={1}
              style={{ color: colors.muted, fontSize: 12 }}
            >
              {currentTrack.artist ?? "Unknown artist"}
            </Text>
          </View>
        </Pressable>

        {isLoading ? (
          <View style={{ paddingHorizontal: 14 }}>
            <ActivityIndicator color={colors.text} size="small" />
          </View>
        ) : (
          <Pressable
            accessibilityLabel={isPlaying ? "Pause" : "Play"}
            accessibilityRole="button"
            hitSlop={10}
            onPress={togglePlayPause}
            style={{ padding: 12 }}
          >
            <Ionicons
              color={colors.text}
              name={isPlaying ? "pause" : "play"}
              size={24}
            />
          </Pressable>
        )}

        <Pressable
          accessibilityLabel="Next track"
          accessibilityRole="button"
          hitSlop={10}
          onPress={next}
          style={{ padding: 12 }}
        >
          <Ionicons color={colors.text} name="play-skip-forward" size={22} />
        </Pressable>
      </View>
    </View>
  );
}
