import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useState } from "react";
import {
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CoverArt } from "../components/CoverArt";
import { formatTime } from "../formatTime";
import type { RootStackParamList } from "../navigation/types";
import { usePlayback } from "../playback/PlaybackProvider";
import { colors } from "../theme";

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
    isPlaying,
    next,
    position,
    previous,
    seekTo,
    togglePlayPause,
  } = usePlayback();
  const [progressWidth, setProgressWidth] = useState(0);

  const artworkSize = Math.min(width - 48, height * 0.42, 360);
  const progress =
    duration > 0 ? Math.min(Math.max(position / duration, 0), 1) : 0;

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        flex: 1,
        paddingBottom: insets.bottom + 12,
        paddingHorizontal: 24,
        paddingTop: insets.top + 8,
      }}
    >
      <View style={{ alignItems: "center", height: 44, justifyContent: "center" }}>
        <Pressable
          accessibilityLabel="Close player"
          accessibilityRole="button"
          hitSlop={12}
          onPress={() => navigation.goBack()}
          style={{
            left: 0,
            padding: 8,
            position: "absolute",
          }}
        >
          <Ionicons color={colors.text} name="chevron-down" size={30} />
        </Pressable>
        <Text style={{ color: colors.muted, fontSize: 12 }}>
          Playing from {contextName}
        </Text>
      </View>

      <View style={{ alignItems: "center", flex: 1, justifyContent: "center" }}>
        {currentTrack ? (
          <>
            <CoverArt
              radius={8}
              size={artworkSize}
              uri={currentArtworkUrl}
            />
            <View style={{ marginTop: 36, width: "100%" }}>
              <Text
                numberOfLines={2}
                style={{ color: colors.text, fontSize: 26, fontWeight: "700" }}
              >
                {currentTrack.title}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  color: colors.muted,
                  fontSize: 16,
                  marginTop: 6,
                }}
              >
                {currentTrack.artist ?? "Unknown artist"}
              </Text>
            </View>
          </>
        ) : (
          <Text style={{ color: colors.muted, fontSize: 17 }}>
            Nothing is playing.
          </Text>
        )}
      </View>

      {currentTrack ? (
        <View>
          <Pressable
            accessibilityLabel="Seek in track"
            accessibilityRole="adjustable"
            onLayout={(event) => setProgressWidth(event.nativeEvent.layout.width)}
            onPress={(event) => {
              if (progressWidth > 0 && duration > 0) {
                seekTo(
                  (event.nativeEvent.locationX / progressWidth) * duration,
                );
              }
            }}
            style={{ height: 24, justifyContent: "center" }}
          >
            <View
              style={{
                backgroundColor: colors.highlight,
                borderRadius: 2,
                height: 4,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  backgroundColor: colors.text,
                  height: 4,
                  width: `${progress * 100}%`,
                }}
              />
            </View>
          </Pressable>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginTop: 2,
            }}
          >
            <Text style={{ color: colors.muted, fontSize: 12 }}>
              {formatTime(position)}
            </Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>
              {formatTime(duration)}
            </Text>
          </View>

          <View
            style={{
              alignItems: "center",
              flexDirection: "row",
              justifyContent: "center",
              marginTop: 18,
            }}
          >
            <Pressable
              accessibilityLabel="Previous track"
              accessibilityRole="button"
              hitSlop={12}
              onPress={previous}
              style={{ padding: 12 }}
            >
              <Ionicons color={colors.text} name="play-skip-back" size={34} />
            </Pressable>

            <Pressable
              accessibilityLabel={isPlaying ? "Pause" : "Play"}
              accessibilityRole="button"
              hitSlop={10}
              onPress={togglePlayPause}
              style={{
                alignItems: "center",
                backgroundColor: colors.accent,
                borderRadius: 36,
                height: 72,
                justifyContent: "center",
                marginHorizontal: 30,
                width: 72,
              }}
            >
              <Ionicons
                color={colors.background}
                name={isPlaying ? "pause" : "play"}
                size={36}
                style={{ marginLeft: isPlaying ? 0 : 3 }}
              />
            </Pressable>

            <Pressable
              accessibilityLabel="Next track"
              accessibilityRole="button"
              hitSlop={12}
              onPress={next}
              style={{ padding: 12 }}
            >
              <Ionicons color={colors.text} name="play-skip-forward" size={34} />
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}
