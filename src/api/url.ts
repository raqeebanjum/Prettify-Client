type QueryValue = string | number;

export function normalizeServerUrl(serverUrl: string): string {
  return serverUrl.trim().replace(/\/+$/, "");
}

export function buildUrl(
  serverUrl: string,
  endpoint: string,
  params: Record<string, QueryValue | undefined>,
): string {
  const query = Object.entries(params)
    .filter((entry): entry is [string, QueryValue] => entry[1] !== undefined)
    .map(([key, value]) => {
      return `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`;
    })
    .join("&");

  return `${normalizeServerUrl(serverUrl)}/rest/${endpoint}?${query}`;
}
