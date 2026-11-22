import { useState } from "react";
import {
  Button,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { ping } from "../api/client";
import { normalizeServerUrl } from "../api/url";
import type { ServerCredentials } from "../api/auth";
import { saveCredentials } from "../storage/credentials";

type Props = {
  onConnected: (credentials: ServerCredentials) => void;
};

const inputStyle = {
  backgroundColor: "#ffffff",
  borderColor: "#888888",
  borderWidth: 1,
  color: "#111111",
  padding: 12,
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
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, gap: 12, padding: 20, paddingTop: 64 }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={{ color: "#111111", fontSize: 24, fontWeight: "600" }}>
          Connect to Navidrome
        </Text>

        <Text style={{ color: "#111111" }}>Server URL</Text>
        <TextInput
          value={serverUrl}
          onChangeText={setServerUrl}
          placeholder="http://192.168.1.10:4533"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          editable={!connecting}
          style={inputStyle}
        />

        <Text style={{ color: "#111111" }}>Username</Text>
        <TextInput
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!connecting}
          style={inputStyle}
        />

        <Text style={{ color: "#111111" }}>Password</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          editable={!connecting}
          style={inputStyle}
        />

        {error ? <Text style={{ color: "#b00020" }}>{error}</Text> : null}

        <Button
          title={connecting ? "Connecting..." : "Connect"}
          onPress={handleConnect}
          disabled={connecting}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
