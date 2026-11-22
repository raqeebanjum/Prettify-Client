import * as SecureStore from "expo-secure-store";

import type { ServerCredentials } from "../api/auth";

const CREDENTIALS_KEY = "server-credentials";

function isServerCredentials(value: unknown): value is ServerCredentials {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.serverUrl === "string" &&
    typeof candidate.username === "string" &&
    typeof candidate.password === "string"
  );
}

export async function saveCredentials(credentials: ServerCredentials): Promise<void> {
  await SecureStore.setItemAsync(CREDENTIALS_KEY, JSON.stringify(credentials));
}

export async function loadCredentials(): Promise<ServerCredentials | null> {
  const saved = await SecureStore.getItemAsync(CREDENTIALS_KEY);
  if (!saved) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(saved);
    return isServerCredentials(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function clearCredentials(): Promise<void> {
  await SecureStore.deleteItemAsync(CREDENTIALS_KEY);
}
