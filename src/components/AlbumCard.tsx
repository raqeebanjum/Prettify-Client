import { Pressable, StyleSheet, Text } from "react-native";

import type { Album } from "../api/client";
import { colors } from "../theme";
import { CoverArt } from "./CoverArt";

type Props = {
  album: Album;
  artworkUrl?: string;
  onPress: () => void;
  size: number;
};

export function AlbumCard({ album, artworkUrl, onPress, size }: Props) {
  return (
    <Pressable
      accessibilityLabel={`Open ${album.name} by ${album.artist ?? "unknown artist"}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { width: size },
        pressed && styles.pressed,
      ]}
    >
      <CoverArt radius={12} size={size} uri={artworkUrl} />
      <Text numberOfLines={1} style={styles.name}>
        {album.name}
      </Text>
      <Text numberOfLines={1} style={styles.artist}>
        {album.artist ?? "Unknown artist"}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 18,
  },
  pressed: {
    opacity: 0.7,
  },
  name: {
    color: colors.text,
    fontSize: 14.5,
    fontWeight: "600",
    letterSpacing: -0.1,
    marginTop: 9,
  },
  artist: {
    color: colors.muted,
    fontSize: 12.5,
    marginTop: 2,
  },
});
