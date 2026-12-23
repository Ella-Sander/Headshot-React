export function previewUrl(value, base) {
  if (typeof value !== 'string' || !value.trim() || value.length > 2048) return null;
  try {
    const url = new URL(value, base);
    const host = url.hostname;
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port ||
        !/^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*$/i.test(host) ||
        /(?:^|\.)(?:localhost|local|internal|test|invalid|onion)$/i.test(host)) return null;
    url.hash = '';
    return url.href;
  } catch {
    return null;
  }
}
