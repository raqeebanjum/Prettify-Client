import * as Crypto from "expo-crypto";

import { createAuthParams, type ServerCredentials } from "./auth";
import { buildUrl } from "./url";

const CLIENT_NAME = "Prettify";
const API_VERSION = "1.16.1";

export type { ServerCredentials };

export type Track = {
  id: string;
  title: string;
  album?: string;
  artist?: string;
  coverArt?: string;
  duration?: number;
};

type SubsonicBody<T> = T & {
  status: "ok" | "failed";
  error?: {
    code?: number;
    message?: string;
  };
};

type SubsonicEnvelope<T> = {
  "subsonic-response"?: SubsonicBody<T>;
};

type SearchBody = {
  searchResult3?: {
    song?: Track[];
  };
};

const TRACK_PAGE_SIZE = 500;

async function authParams(credentials: ServerCredentials) {
  const salt = Crypto.randomUUID();
  return createAuthParams(
    credentials.username,
    credentials.password,
    salt,
    (value) =>
      Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.MD5, value, {
        encoding: Crypto.CryptoEncoding.HEX,
      }),
  );
}

async function request<T>(
  credentials: ServerCredentials,
  endpoint: string,
  params: Record<string, string | number | undefined> = {},
): Promise<SubsonicBody<T>> {
  const auth = await authParams(credentials);
  const url = buildUrl(credentials.serverUrl, endpoint, {
    ...auth,
    v: API_VERSION,
    c: CLIENT_NAME,
    f: "json",
    ...params,
  });

  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error("Could not reach the server. Check the address and your network connection.");
  }

  if (!response.ok) {
    throw new Error(`The server returned HTTP ${response.status}.`);
  }

  let data: SubsonicEnvelope<T>;
  try {
    data = (await response.json()) as SubsonicEnvelope<T>;
  } catch {
    throw new Error("The server returned a response that was not valid JSON.");
  }

  const body = data["subsonic-response"];
  if (!body) {
    throw new Error("The server returned an unexpected response.");
  }
  if (body.status === "failed") {
    throw new Error(body.error?.message ?? "The server rejected the request.");
  }

  return body;
}

export async function ping(credentials: ServerCredentials): Promise<void> {
  await request<Record<string, never>>(credentials, "ping");
}

export async function getStreamUrls(
  credentials: ServerCredentials,
  trackIds: string[],
): Promise<Record<string, string>> {
  const auth = await authParams(credentials);

  return Object.fromEntries(
    trackIds.map((trackId) => [
      trackId,
      buildUrl(credentials.serverUrl, "stream", {
        ...auth,
        v: API_VERSION,
        c: CLIENT_NAME,
        id: trackId,
      }),
    ]),
  );
}

export async function getCoverArtUrls(
  credentials: ServerCredentials,
  coverArtIds: string[],
  size = 300,
): Promise<Record<string, string>> {
  const ids = [...new Set(coverArtIds.filter(Boolean))];
  if (ids.length === 0) {
    return {};
  }

  const auth = await authParams(credentials);
  return Object.fromEntries(
    ids.map((coverArtId) => [
      coverArtId,
      buildUrl(credentials.serverUrl, "getCoverArt", {
        ...auth,
        v: API_VERSION,
        c: CLIENT_NAME,
        id: coverArtId,
        size,
      }),
    ]),
  );
}

export async function getAllTracks(
  credentials: ServerCredentials,
): Promise<Track[]> {
  const tracks: Track[] = [];
  let offset = 0;

  while (true) {
    const body = await request<SearchBody>(credentials, "search3", {
      query: "",
      songCount: TRACK_PAGE_SIZE,
      songOffset: offset,
      artistCount: 0,
      albumCount: 0,
    });
    const page = body.searchResult3?.song ?? [];
    tracks.push(...page);

    if (page.length < TRACK_PAGE_SIZE) {
      return tracks;
    }
    offset += page.length;
  }
}

export async function searchTracks(
  credentials: ServerCredentials,
  query: string,
): Promise<Track[]> {
  const term = query.trim();
  if (!term) {
    return [];
  }

  const body = await request<SearchBody>(credentials, "search3", {
    query: term,
    songCount: 100,
    artistCount: 0,
    albumCount: 0,
  });
  return body.searchResult3?.song ?? [];
}
