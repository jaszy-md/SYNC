// Vite supplies BASE_URL; native Node tests use the root by default.
export function assetUrl(url, base = import.meta.env?.BASE_URL ?? '/') {
  if (!url.startsWith('/assets/')) return url;
  return base.replace(/\/$/, '') + url;
}
