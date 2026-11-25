import Ionicons from "@expo/vector-icons/Ionicons";
import { Image, View } from "react-native";

import { colors } from "../theme";

type Props = {
  size: number;
  uri?: string;
  radius?: number;
};

export function CoverArt({ size, uri, radius = 4 }: Props) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        overflow: "hidden",
        backgroundColor: colors.highlight,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size }}
          resizeMode="cover"
        />
      ) : (
        <Ionicons name="musical-notes" size={size * 0.32} color={colors.muted} />
      )}
    </View>
  );
}
