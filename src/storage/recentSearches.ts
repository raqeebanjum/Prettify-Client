import * as SecureStore from "expo-secure-store";

import { parseRecentSearches } from "../recentSearches";

const RECENT_SEARCHES_KEY = "recent-searches";

export async function loadRecentSearches(): Promise<string[]> {
  try {
    return parseRecentSearches(
      await SecureStore.getItemAsync(RECENT_SEARCHES_KEY),
    );
  } catch {
    return [];
  }
}

export async function saveRecentSearches(searches: string[]): Promise<void> {
  try {
    await SecureStore.setItemAsync(
      RECENT_SEARCHES_KEY,
      JSON.stringify(searches),
    );
  } catch {
    // Recent searches are a convenience, so a storage failure should not interrupt search.
  }
}
