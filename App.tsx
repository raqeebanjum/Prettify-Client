import Ionicons from "@expo/vector-icons/Ionicons";
import { DarkTheme, NavigationContainer } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { StatusBar, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import type { ServerCredentials } from "./src/api/auth";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { PlaybackProvider } from "./src/playback/PlaybackProvider";
import { ConnectScreen } from "./src/screens/ConnectScreen";
import { clearCredentials, loadCredentials } from "./src/storage/credentials";
import { colors } from "./src/theme";

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.accent,
    background: colors.background,
    card: colors.background,
    text: colors.text,
    border: colors.border,
    notification: colors.accent,
  },
};

export default function App() {
  const [credentials, setCredentials] = useState<ServerCredentials | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    loadCredentials()
      .catch(() => null)
      .then((saved) => {
        if (active) {
          setCredentials(saved);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function changeServer() {
    try {
      await clearCredentials();
    } catch {
      // The connection form is still reachable even if clearing the keychain fails.
    } finally {
      setCredentials(null);
    }
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      {loading ? (
        <View style={styles.loading}>
          <View style={styles.mark}>
            <Ionicons color={colors.accentInk} name="musical-notes" size={24} />
          </View>
          <Text style={styles.loadingText}>Loading Prettify…</Text>
        </View>
      ) : credentials ? (
        <PlaybackProvider credentials={credentials}>
          <NavigationContainer theme={navigationTheme}>
            <AppNavigator
              credentials={credentials}
              onChangeServer={changeServer}
            />
          </NavigationContainer>
        </PlaybackProvider>
      ) : (
        <ConnectScreen onConnected={setCredentials} />
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    alignItems: "center",
    backgroundColor: colors.background,
    flex: 1,
    gap: 16,
    justifyContent: "center",
  },
  mark: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: 14,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  loadingText: {
    color: colors.muted,
    fontSize: 13,
  },
});
