import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ping } from "../api/client";
import type { ServerCredentials } from "../api/auth";
import { normalizeServerUrl } from "../api/url";
import { saveCredentials } from "../storage/credentials";
import { colors } from "../theme";

type Props = {
  onConnected: (credentials: ServerCredentials) => void;
};

const inputStyle = {
  backgroundColor: colors.surface,
  borderColor: colors.border,
  borderRadius: 8,
  borderWidth: 1,
  color: colors.text,
  fontSize: 16,
  paddingHorizontal: 14,
  paddingVertical: 13,
};

export function ConnectScreen({ onConnected }: Props) {
  const [serverUrl, setServerUrl] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      setError(caught instanceof Error ? caught.message : "Could not connect to the server.");
    } finally {
      setConnecting(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            padding: 24,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ alignSelf: "center", maxWidth: 420, width: "100%" }}>
            <View
              style={{
                alignItems: "center",
                alignSelf: "flex-start",
                backgroundColor: colors.accent,
                borderRadius: 16,
                height: 64,
                justifyContent: "center",
                marginBottom: 24,
                width: 64,
              }}
            >
              <Ionicons color={colors.background} name="musical-notes" size={30} />
            </View>

            <Text style={{ color: colors.text, fontSize: 38, fontWeight: "700" }}>
              Prettify
            </Text>
            <Text
              style={{
                color: colors.muted,
                fontSize: 16,
                lineHeight: 23,
                marginBottom: 36,
                marginTop: 8,
              }}
            >
              Connect to your Navidrome server and bring your library with you.
            </Text>

            <Text style={{ color: colors.text, fontSize: 13, marginBottom: 7 }}>
              Server URL
            </Text>
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              editable={!connecting}
              keyboardType="url"
              onChangeText={setServerUrl}
              placeholder="http://192.168.1.10:4533"
              placeholderTextColor={colors.muted}
              style={inputStyle}
              textContentType="URL"
              value={serverUrl}
            />

            <Text
              style={{
                color: colors.text,
                fontSize: 13,
                marginBottom: 7,
                marginTop: 18,
              }}
            >
              Username
            </Text>
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              editable={!connecting}
              onChangeText={setUsername}
              placeholderTextColor={colors.muted}
              style={inputStyle}
              textContentType="username"
              value={username}
            />

            <Text
              style={{
                color: colors.text,
                fontSize: 13,
                marginBottom: 7,
                marginTop: 18,
              }}
            >
              Password
            </Text>
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              editable={!connecting}
              onChangeText={setPassword}
              placeholderTextColor={colors.muted}
              secureTextEntry
              style={inputStyle}
              textContentType="password"
              value={password}
            />

            {error ? (
              <Text
                style={{
                  color: colors.danger,
                  fontSize: 13,
                  lineHeight: 18,
                  marginTop: 16,
                }}
              >
                {error}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              disabled={connecting}
              onPress={() => {
                void handleConnect();
              }}
              style={({ pressed }) => ({
                alignItems: "center",
                backgroundColor: colors.accent,
                borderRadius: 999,
                height: 52,
                justifyContent: "center",
                marginTop: 28,
                opacity: connecting ? 0.6 : pressed ? 0.8 : 1,
              })}
            >
              {connecting ? (
                <ActivityIndicator color={colors.background} />
              ) : (
                <Text
                  style={{
                    color: colors.background,
                    fontSize: 16,
                    fontWeight: "700",
                  }}
                >
                  Connect
                </Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
