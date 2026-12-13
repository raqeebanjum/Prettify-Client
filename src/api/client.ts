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
  track?: number;
};

export type Album = {
  id: string;
  name: string;
  artist?: string;
  coverArt?: string;
  duration?: number;
  songCount?: number;
  year?: number;
};

export type AlbumDetail = Album & {
  songs: Track[];
};

export type Artist = {
  id: string;
  name: string;
  albumCount?: number;
  coverArt?: string;
};

export type ArtistSection = {
  name: string;
  artists: Artist[];
};

export type ArtistDetail = Artist & {
  albums: Album[];
};

export type LyricLine = {
  start?: number;
  value: string;
};

export type TrackLyrics = {
  lines: LyricLine[];
  synced: boolean;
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

type AlbumListBody = {
  albumList2?: {
    album?: Album[];
  };
};

type RandomSongsBody = {
  randomSongs?: {
    song?: Track[];
  };
};

type AlbumBody = {
  album?: Album & {
    song?: Track[];
  };
};

type ArtistsBody = {
  artists?: {
    index?: Array<{
      name?: string;
      artist?: Artist[];
    }>;
  };
};

type ArtistBody = {
  artist?: Artist & {
    album?: Album[];
  };
};

type LyricsBySongIdBody = {
  lyricsList?: {
    structuredLyrics?: Array<{
      offset?: number;
      synced?: boolean;
      line?: Array<{
        start?: number;
        value?: string;
      }>;
    }>;
  };
};

type LegacyLyricsBody = {
  lyrics?: {
    value?: string;
  };
};

async function searchSongs(
  credentials: ServerCredentials,
  query: string,
  songOffset: number,
  songCount: number,
): Promise<Track[]> {
  const body = await request<SearchBody>(credentials, "search3", {
    query,
    songCount,
    songOffset,
    artistCount: 0,
    albumCount: 0,
  });
  return body.searchResult3?.song ?? [];
}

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

export async function scrobble(
  credentials: ServerCredentials,
  trackId: string,
): Promise<void> {
  await request<Record<string, never>>(credentials, "scrobble", {
    id: trackId,
    submission: "true",
    time: Date.now(),
  });
}

export async function getStreamUrls(
  credentials: ServerCredentials,
  trackIds: string[],
  maxBitRate = 0,
): Promise<Record<string, string>> {
  const auth = await authParams(credentials);
  const quality = maxBitRate > 0 ? { maxBitRate: String(maxBitRate) } : {};

  return Object.fromEntries(
    trackIds.map((trackId) => [
      trackId,
      buildUrl(credentials.serverUrl, "stream", {
        ...auth,
        v: API_VERSION,
        c: CLIENT_NAME,
        id: trackId,
        ...quality,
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

export async function getTracksPage(
  credentials: ServerCredentials,
  offset: number,
  limit: number,
): Promise<Track[]> {
  return searchSongs(credentials, "", offset, limit);
}

type AlbumListType = "alphabeticalByName" | "newest" | "recent";

async function getAlbumList(
  credentials: ServerCredentials,
  type: AlbumListType,
  offset: number,
  limit: number,
): Promise<Album[]> {
  const body = await request<AlbumListBody>(credentials, "getAlbumList2", {
    type,
    size: limit,
    offset,
  });
  return body.albumList2?.album ?? [];
}

export async function getAlbumsPage(
  credentials: ServerCredentials,
  offset: number,
  limit: number,
): Promise<Album[]> {
  return getAlbumList(credentials, "alphabeticalByName", offset, limit);
}

export async function getNewestAlbums(
  credentials: ServerCredentials,
  limit: number,
): Promise<Album[]> {
  return getAlbumList(credentials, "newest", 0, limit);
}

export async function getRecentAlbums(
  credentials: ServerCredentials,
  limit: number,
): Promise<Album[]> {
  return getAlbumList(credentials, "recent", 0, limit);
}

export async function getRandomSongs(
  credentials: ServerCredentials,
  size: number,
): Promise<Track[]> {
  const body = await request<RandomSongsBody>(credentials, "getRandomSongs", {
    size,
  });
  return body.randomSongs?.song ?? [];
}

export async function getAlbum(
  credentials: ServerCredentials,
  albumId: string,
): Promise<AlbumDetail> {
  const body = await request<AlbumBody>(credentials, "getAlbum", {
    id: albumId,
  });
  if (!body.album) {
    throw new Error("The server did not return that album.");
  }

  const { song, ...album } = body.album;
  return { ...album, songs: song ?? [] };
}

export async function getArtists(
  credentials: ServerCredentials,
): Promise<ArtistSection[]> {
  const body = await request<ArtistsBody>(credentials, "getArtists");
  return (body.artists?.index ?? [])
    .map((index) => ({
      name: index.name ?? "#",
      artists: index.artist ?? [],
    }))
    .filter((section) => section.artists.length > 0);
}

export async function getArtist(
  credentials: ServerCredentials,
  artistId: string,
): Promise<ArtistDetail> {
  const body = await request<ArtistBody>(credentials, "getArtist", {
    id: artistId,
  });
  if (!body.artist) {
    throw new Error("The server did not return that artist.");
  }

  const { album, ...artist } = body.artist;
  return { ...artist, albums: album ?? [] };
}

export function parseLyrics(value: string): TrackLyrics {
  const timestampPattern = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
  const metadataPattern = /^\[[a-z]+:.*\]$/i;
  const parsed: LyricLine[] = [];
  let hasTimestamps = false;

  for (const raw of value.split(/\r?\n/)) {
    const timestamps = [...raw.matchAll(timestampPattern)];
    const text = raw.replace(timestampPattern, "").trim();

    if (timestamps.length === 0) {
      if (text && !metadataPattern.test(raw.trim())) {
        parsed.push({ value: text });
      }
      continue;
    }

    hasTimestamps = true;
    if (!text) {
      continue;
    }

    for (const match of timestamps) {
      const minutes = Number(match[1]);
      const seconds = Number(match[2]);
      const fraction = match[3] ? Number(`0.${match[3]}`) : 0;
      parsed.push({
        start: minutes * 60 + seconds + fraction,
        value: text,
      });
    }
  }

  if (!hasTimestamps) {
    return { lines: parsed, synced: false };
  }

  const lines = parsed
    .filter((line) => line.start !== undefined)
    .sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
  return { lines, synced: lines.length > 0 };
}

const lyricsCache = new Map<string, TrackLyrics | null>();

function structuredLyrics(body: LyricsBySongIdBody): TrackLyrics | null {
  const candidates = (body.lyricsList?.structuredLyrics ?? []).filter(
    (entry) => (entry.line?.length ?? 0) > 0,
  );
  const entry = candidates.find((item) => item.synced) ?? candidates[0];
  if (!entry) {
    return null;
  }

  const offset = entry.offset ?? 0;
  const lines = (entry.line ?? [])
    .map((line) => ({
      start:
        line.start !== undefined
          ? (line.start - offset) / 1000
          : undefined,
      value: (line.value ?? "").trim(),
    }))
    .filter((line) => line.value.length > 0);

  if (lines.length === 0) {
    return null;
  }

  const synced =
    entry.synced === true && lines.some((line) => line.start !== undefined);
  if (synced) {
    lines.sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
  }

  return { lines, synced };
}

export async function getLyrics(
  credentials: ServerCredentials,
  track: Track,
): Promise<TrackLyrics | null> {
  const cacheKey = `${credentials.serverUrl}:${track.id}`;
  if (lyricsCache.has(cacheKey)) {
    return lyricsCache.get(cacheKey) ?? null;
  }

  let result: TrackLyrics | null = null;
  try {
    const body = await request<LyricsBySongIdBody>(
      credentials,
      "getLyricsBySongId",
      { id: track.id },
    );
    result = structuredLyrics(body);
  } catch {
    // Older servers may not expose the OpenSubsonic lyrics endpoint.
  }

  if (!result && track.artist) {
    const body = await request<LegacyLyricsBody>(credentials, "getLyrics", {
      artist: track.artist,
      title: track.title,
    });
    if (body.lyrics?.value) {
      const parsed = parseLyrics(body.lyrics.value);
      if (parsed.lines.length > 0) {
        result = parsed;
      }
    }
  }

  lyricsCache.set(cacheKey, result);
  return result;
}

export async function searchTracks(
  credentials: ServerCredentials,
  query: string,
): Promise<Track[]> {
  const term = query.trim();
  return term ? searchSongs(credentials, term, 0, 100) : [];
}
