import { Pressable, Text, View } from "react-native";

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
      accessibilityRole="button"
      accessibilityLabel={`Play ${track.title} by ${track.artist ?? "unknown artist"}`}
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: "center",
        flexDirection: "row",
        gap: 12,
        paddingHorizontal: 20,
        paddingVertical: 6,
        opacity: pressed ? 0.65 : 1,
      })}
    >
      <CoverArt uri={artworkUrl} size={48} />
      <View style={{ flex: 1 }}>
        <Text
          numberOfLines={1}
          style={{
            color: active ? colors.accent : colors.text,
            fontSize: 16,
            fontWeight: "500",
          }}
        >
          {track.title}
        </Text>
        <Text numberOfLines={1} style={{ color: colors.muted, fontSize: 13 }}>
          {track.artist ?? "Unknown artist"}
        </Text>
      </View>
      <Text style={{ color: colors.muted, fontSize: 13 }}>
        {formatTime(track.duration)}
      </Text>
    </Pressable>
  );
}
