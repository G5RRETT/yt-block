const shortsPathPattern = /(^|\/)shorts(?:\/|$)/i;

export function isYouTubeHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === "youtube.com" || host.endsWith(".youtube.com");
}

export function isShortsPath(pathname: string): boolean {
  const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return shortsPathPattern.test(normalizedPath);
}

export function isShortsUrl(
  input: string | URL,
  baseUrl = globalThis.location?.href ?? "https://www.youtube.com/",
): boolean {
  try {
    const url = input instanceof URL ? input : new URL(input, baseUrl);
    return isYouTubeHost(url.hostname) && isShortsPath(url.pathname);
  } catch {
    return false;
  }
}

export function youtubeHomeUrl(origin: string): string {
  return `${origin}/`;
}
