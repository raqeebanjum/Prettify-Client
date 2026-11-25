import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Alert, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { LibraryStackParamList } from "../navigation/types";
import { colors } from "../theme";

type Props = {
  onChangeServer: () => Promise<void>;
};

export function LibraryScreen({ onChangeServer }: Props) {
  const navigation =
    useNavigation<NativeStackNavigationProp<LibraryStackParamList>>();

  function confirmChangeServer() {
    Alert.alert(
      "Change server",
      "This removes the saved login from this phone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Change",
          style: "destructive",
          onPress: () => {
            void onChangeServer();
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          alignItems: "center",
          flexDirection: "row",
          justifyContent: "space-between",
          paddingHorizontal: 20,
          paddingTop: 8,
        }}
      >
        <Text style={{ color: colors.text, fontSize: 30, fontWeight: "700" }}>
          Your Library
        </Text>
        <Pressable
          accessibilityLabel="Change server"
          accessibilityRole="button"
          hitSlop={10}
          onPress={confirmChangeServer}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
        >
          <Ionicons color={colors.muted} name="settings-outline" size={24} />
        </Pressable>
      </View>

      <Text
        style={{
          color: colors.text,
          fontSize: 16,
          fontWeight: "600",
          marginBottom: 12,
          marginHorizontal: 20,
          marginTop: 32,
        }}
      >
        Playlists
      </Text>

      <Pressable
        accessibilityLabel="Open All Tracks"
        accessibilityRole="button"
        onPress={() => navigation.navigate("AllTracks")}
        style={({ pressed }) => ({
          alignItems: "center",
          flexDirection: "row",
          gap: 14,
          opacity: pressed ? 0.7 : 1,
          paddingHorizontal: 20,
          paddingVertical: 8,
        })}
      >
        <View
          style={{
            alignItems: "center",
            backgroundColor: colors.accent,
            borderRadius: 4,
            height: 64,
            justifyContent: "center",
            width: 64,
          }}
        >
          <Ionicons color={colors.background} name="musical-notes" size={28} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontSize: 17, fontWeight: "600" }}>
            All Tracks
          </Text>
          <Text style={{ color: colors.muted, fontSize: 13, marginTop: 3 }}>
            Every song on your server
          </Text>
        </View>
        <Ionicons color={colors.muted} name="chevron-forward" size={20} />
      </Pressable>
    </SafeAreaView>
  );
}
