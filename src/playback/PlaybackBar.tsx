import TrackPlayer, { useActiveMediaItem, useIsPlaying } from "@rntp/player";
import { Button, Text, View } from "react-native";

export function PlaybackBar() {
  const activeTrack = useActiveMediaItem();
  const isPlaying = useIsPlaying();

  if (!activeTrack) {
    return null;
  }

  return (
    <View
      style={{
        borderTopColor: "#dddddd",
        borderTopWidth: 1,
        gap: 4,
        paddingTop: 12,
      }}
    >
      <Text style={{ color: "#111111", fontWeight: "600" }} numberOfLines={1}>
        {activeTrack.title ?? "Unknown track"}
      </Text>
      <Text style={{ color: "#555555" }} numberOfLines={1}>
        {activeTrack.artist ?? "Unknown artist"}
      </Text>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          paddingVertical: 4,
        }}
      >
        <Button title="Previous" onPress={() => TrackPlayer.skipToPrevious()} />
        <Button
          title={isPlaying ? "Pause" : "Play"}
          onPress={() => {
            if (isPlaying) {
              TrackPlayer.pause();
            } else {
              TrackPlayer.play();
            }
          }}
        />
        <Button title="Next" onPress={() => TrackPlayer.skipToNext()} />
      </View>
    </View>
  );
}
