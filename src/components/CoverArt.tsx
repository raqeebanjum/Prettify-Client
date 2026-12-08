import Ionicons from "@expo/vector-icons/Ionicons";
import { Image, StyleSheet, View } from "react-native";

import { colors } from "../theme";

type Props = {
  size: number;
  uri?: string;
  radius?: number;
};

export function CoverArt({ size, uri, radius = 10 }: Props) {
  return (
    <View
      style={[
        styles.frame,
        {
          borderRadius: radius,
          height: size,
          width: size,
        },
      ]}
    >
      {uri ? (
        <Image
          accessibilityIgnoresInvertColors
          resizeMode="cover"
          source={{ uri }}
          style={{ height: size, width: size }}
        />
      ) : (
        <Ionicons color={colors.faint} name="musical-notes" size={size * 0.34} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: "center",
    backgroundColor: colors.highlight,
    borderColor: "rgba(255, 255, 255, 0.06)",
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
    overflow: "hidden",
  },
});
