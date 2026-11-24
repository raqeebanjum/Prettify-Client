import * as Crypto from "expo-crypto";

import { createAuthParams, type ServerCredentials } from "./auth";
import { buildUrl } from "./url";

const CLIENT_NAME = "Prettify";
const API_VERSION = "1.16.1";

export type { ServerCredentials };

export type Artist = {
  id: string;
  name: string;
  albumCount?: number;
};

export type Album = {
  id: string;
  name: string;
  artist?: string;
  year?: number;
  songCount?: number;
};

export type Track = {
  id: string;
  title: string;
  artist?: string;
  contentType?: string;
  duration?: number;
  track?: number;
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

type ArtistsBody = {
  artists?: {
    index?: Array<{
      artist?: Artist[];
    }>;
  };
};

type ArtistBody = {
  artist?: {
    album?: Album[];
  };
};

type AlbumBody = {
  album?: {
    song?: Track[];
  };
};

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

export async function getArtists(credentials: ServerCredentials): Promise<Artist[]> {
  const body = await request<ArtistsBody>(credentials, "getArtists");
  return body.artists?.index?.flatMap((index) => index.artist ?? []) ?? [];
}

export async function getArtist(
  credentials: ServerCredentials,
  artistId: string,
): Promise<Album[]> {
  const body = await request<ArtistBody>(credentials, "getArtist", { id: artistId });
  return body.artist?.album ?? [];
}

export async function getAlbum(
  credentials: ServerCredentials,
  albumId: string,
): Promise<Track[]> {
  const body = await request<AlbumBody>(credentials, "getAlbum", { id: albumId });
  return body.album?.song ?? [];
}

export async function getStreamUrl(
  credentials: ServerCredentials,
  trackId: string,
): Promise<string> {
  const auth = await authParams(credentials);
  return buildUrl(credentials.serverUrl, "stream", {
    ...auth,
    v: API_VERSION,
    c: CLIENT_NAME,
    f: "json",
    id: trackId,
  });
}
