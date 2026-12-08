import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ping } from "../api/client";
import type { ServerCredentials } from "../api/auth";
import { normalizeServerUrl } from "../api/url";
import { saveCredentials } from "../storage/credentials";
import { colors, shadow } from "../theme";

type Props = {
  onConnected: (credentials: ServerCredentials) => void;
};

type Field = "url" | "username" | "password" | null;

export function ConnectScreen({ onConnected }: Props) {
  const [serverUrl, setServerUrl] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState<Field>(null);

  async function handleConnect() {
    const cleanUrl = normalizeServerUrl(serverUrl);
    const cleanUsername = username.trim();

    if (!cleanUrl || !cleanUsername || !password) {
      setError("Enter the server URL, username, and password.");
      return;
    }
    if (!/^https?:\/\//i.test(cleanUrl)) {
      setError("Server URL must start with http:// or https://.");
      return;
    }

    const credentials = {
      serverUrl: cleanUrl,
      username: cleanUsername,
      password,
    };

    setConnecting(true);
    setError(null);
    try {
      await ping(credentials);
      await saveCredentials(credentials);
      onConnected(credentials);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not connect to the server.",
      );
    } finally {
      setConnecting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View pointerEvents="none" style={styles.glowTop} />
      <View pointerEvents="none" style={styles.glowBottom} />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>
            <View style={styles.brandRow}>
              <View style={styles.mark}>
                <Ionicons color={colors.accentInk} name="musical-notes" size={26} />
              </View>
              <Text style={styles.wordmark}>Prettify</Text>
            </View>

            <Text style={styles.title}>Connect your server</Text>
            <Text style={styles.sub}>
              Sign in to your own Prettify server to bring your library with you.
            </Text>

            <View style={styles.card}>
              <Text style={styles.label}>Server URL</Text>
              <TextInput
                autoCapitalize="none"
                autoCorrect={false}
                editable={!connecting}
                keyboardType="url"
                onBlur={() => setFocused(null)}
                onChangeText={setServerUrl}
                onFocus={() => setFocused("url")}
                placeholder="http://192.168.1.10:4747"
                placeholderTextColor={colors.faint}
                style={[styles.input, focused === "url" && styles.inputFocused]}
                textContentType="URL"
                value={serverUrl}
              />

              <Text style={[styles.label, styles.labelSpaced]}>Username</Text>
              <TextInput
                autoCapitalize="none"
                autoCorrect={false}
                editable={!connecting}
                onBlur={() => setFocused(null)}
                onChangeText={setUsername}
                onFocus={() => setFocused("username")}
                placeholder="admin"
                placeholderTextColor={colors.faint}
                style={[
                  styles.input,
                  focused === "username" && styles.inputFocused,
                ]}
                textContentType="username"
                value={username}
              />

              <Text style={[styles.label, styles.labelSpaced]}>
                Device token
              </Text>
              <TextInput
                autoCapitalize="none"
                autoCorrect={false}
                editable={!connecting}
                onBlur={() => setFocused(null)}
                onChangeText={setPassword}
                onFocus={() => setFocused("password")}
                placeholder="pst_…"
                placeholderTextColor={colors.faint}
                secureTextEntry
                style={[
                  styles.input,
                  focused === "password" && styles.inputFocused,
                ]}
                textContentType="password"
                value={password}
              />
              <Text style={styles.hint}>
                Create a device token in the server console under Users. Your
                web password will not work here.
              </Text>

              {error ? (
                <View style={styles.errorBox}>
                  <Ionicons
                    color={colors.danger}
                    name="alert-circle-outline"
                    size={16}
                  />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <Pressable
                accessibilityRole="button"
                disabled={connecting}
                onPress={() => {
                  void handleConnect();
                }}
                style={({ pressed }) => [
                  styles.button,
                  (connecting || pressed) && styles.buttonPressed,
                ]}
              >
                {connecting ? (
                  <ActivityIndicator color={colors.accentInk} />
                ) : (
                  <Text style={styles.buttonText}>Connect</Text>
                )}
              </Pressable>
            </View>

            <Text style={styles.foot}>
              Credentials stay on this phone. Nothing is uploaded.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    backgroundColor: colors.background,
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  glowTop: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    height: 260,
    opacity: 0.09,
    position: "absolute",
    right: -90,
    top: -110,
    width: 260,
  },
  glowBottom: {
    backgroundColor: "#5B73FF",
    borderRadius: 999,
    bottom: -140,
    height: 280,
    left: -120,
    opacity: 0.08,
    position: "absolute",
    width: 280,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  content: {
    alignSelf: "center",
    maxWidth: 420,
    width: "100%",
  },
  brandRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    marginBottom: 30,
  },
  mark: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: 15,
    height: 52,
    justifyContent: "center",
    width: 52,
    ...shadow.glow,
  },
  wordmark: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.9,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.6,
  },
  sub: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    maxWidth: 340,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 26,
    padding: 20,
    ...shadow.card,
  },
  label: {
    color: colors.muted,
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 1.1,
    marginBottom: 7,
    textTransform: "uppercase",
  },
  labelSpaced: {
    marginTop: 16,
  },
  input: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 15.5,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  inputFocused: {
    borderColor: "rgba(30, 215, 96, 0.6)",
  },
  hint: {
    color: colors.faint,
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 8,
  },
  errorBox: {
    alignItems: "flex-start",
    backgroundColor: colors.dangerSoft,
    borderColor: "rgba(241, 94, 108, 0.28)",
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 8,
    marginTop: 16,
    padding: 11,
  },
  errorText: {
    color: "#FFB7BE",
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  button: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: 999,
    height: 50,
    justifyContent: "center",
    marginTop: 22,
    ...shadow.glow,
  },
  buttonPressed: {
    opacity: 0.75,
  },
  buttonText: {
    color: colors.accentInk,
    fontSize: 15.5,
    fontWeight: "700",
  },
  foot: {
    color: colors.faint,
    fontSize: 11.5,
    marginTop: 18,
    textAlign: "center",
  },
});
