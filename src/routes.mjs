export const site = 'https://huarunwin.github.io';
export const primary = 'https://huarun.win';
export function target(raw, base) {
  if (!raw || !URL.canParse(raw, base)) return raw;
  const url = new URL(raw, base);
  if (![site, primary].includes(url.origin)) return raw;
  const path = url.pathname.replace(/\/$/, '');
  if (/^\/vps(?:\/|$)/.test(path) || ['', '/jichang', '/history', '/wiki', '/feed', '/articles', '/people'].includes(path))
    return site + path + '/' + url.search + url.hash;
  return primary + url.pathname + url.search + url.hash;
}
export function resource(raw, base) {
  const url = new URL(raw, base);
  if (![site, primary].includes(url.origin)) return null;
  if (/^\/(?:_next\/static\/|vps-assets\/|brand\/|favicon\.svg$|apple-touch-icon\.png$)/.test(url.pathname))
    return '/vps/assets' + url.pathname + url.search + url.hash;
  return null;
}
