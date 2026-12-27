import { primary, resource } from './routes.mjs';

export function assetPath(raw, base, assets) {
  const path = resource(raw, base);
  if (!path) return raw;
  const file = path.slice('/vps/assets/'.length).split(/[?#]/)[0];
  if (!/^(?:(?:vps-assets\/)?_next\/static\/(?:chunks|css)\/[\w.-]+\.(?:js|css)|vps-assets\/(?:ppflight\.svg|providers\/[a-z0-9-]+\/(?:logo|icon|alternate)\.(?:png|svg|ico))|brand\/[\w-]+\.svg|vps-assets\/_next\/static\/brand\/x-logo\.svg|favicon\.svg|apple-touch-icon\.png)$/.test(file) ||
      /(?:master|admin)[.-]/i.test(file)) throw Error('Unexpected asset ' + file);
  assets.add(file);
  return path;
}

// Both the shared build and the independent build can emit absolute CSS URLs.
// Resolve them before publishing, including query strings used by vinext.
export function localCss(css, assets) {
  return css.replace(/url\(\s*(['"]?)(\/(?:brand|vps-assets)\/[^\s'")]+)\1\s*\)/g, (_,q,url) =>
    'url(' + q + assetPath(url, primary, assets) + q + ')');
}
