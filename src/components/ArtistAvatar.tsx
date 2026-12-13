import { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";

import { colors } from "../theme";

type Props = {
  name: string;
  size: number;
  uri?: string;
};

export function ArtistAvatar({ name, size, uri }: Props) {
  const [failed, setFailed] = useState(false);
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  const showImage = Boolean(uri) && !failed;

  return (
    <View
      style={[
        styles.frame,
        { borderRadius: size / 2, height: size, width: size },
      ]}
    >
      {showImage ? (
        <Image
          accessibilityIgnoresInvertColors
          onError={() => setFailed(true)}
          resizeMode="cover"
          source={{ uri }}
          style={{ borderRadius: size / 2, height: size, width: size }}
        />
      ) : (
        <Text style={[styles.initial, { fontSize: size * 0.38 }]}>
          {initial}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: "center",
    backgroundColor: colors.highlight,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
    overflow: "hidden",
  },
  initial: {
    color: colors.textSoft,
    fontWeight: "700",
  },
});
