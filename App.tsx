import { DarkTheme, NavigationContainer } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { StatusBar, Text, View } from "react-native";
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
        <View
          style={{
            alignItems: "center",
            backgroundColor: colors.background,
            flex: 1,
            justifyContent: "center",
          }}
        >
          <Text style={{ color: colors.muted }}>Loading saved server...</Text>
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
