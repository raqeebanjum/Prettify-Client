export function serverLabel(serverUrl: string): string {
  return serverUrl.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}
