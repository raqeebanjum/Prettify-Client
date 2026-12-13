const MAX_RECENT_SEARCHES = 8;

export function addRecentSearch(searches: string[], query: string): string[] {
  const term = query.trim();
  if (!term) {
    return searches;
  }

  const normalized = term.toLowerCase();
  const next = [
    term,
    ...searches.filter((search) => search.toLowerCase() !== normalized),
  ];
  return next.slice(0, MAX_RECENT_SEARCHES);
}

export function removeRecentSearch(
  searches: string[],
  query: string,
): string[] {
  const normalized = query.trim().toLowerCase();
  return searches.filter((search) => search.toLowerCase() !== normalized);
}

export function parseRecentSearches(value: string | null): string[] {
  if (!value) {
    return [];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  const searches: string[] = [];
  for (const entry of parsed) {
    if (typeof entry !== "string") {
      continue;
    }

    const term = entry.trim();
    const duplicate = searches.some(
      (search) => search.toLowerCase() === term.toLowerCase(),
    );
    if (!term || duplicate) {
      continue;
    }

    searches.push(term);
    if (searches.length === MAX_RECENT_SEARCHES) {
      break;
    }
  }

  return searches;
}
