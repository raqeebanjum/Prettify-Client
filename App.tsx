import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import type { ServerCredentials } from "./src/api/auth";
import { clearCredentials, loadCredentials } from "./src/storage/credentials";
import { ConnectScreen } from "./src/screens/ConnectScreen";
import { LibraryTestScreen } from "./src/screens/LibraryTestScreen";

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

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", padding: 20 }}>
        <Text>Loading saved server...</Text>
      </View>
    );
  }

  if (!credentials) {
    return <ConnectScreen onConnected={setCredentials} />;
  }

  return (
    <LibraryTestScreen credentials={credentials} onChangeServer={changeServer} />
  );
}
