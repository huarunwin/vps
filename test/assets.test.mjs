import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assetPath, localCss } from '../src/assets.mjs';

test('both stylesheet layouts keep the brand icon in the project', () => {
  const assets = new Set();
  const icon = 'vps-assets/_next/static/brand/x-logo.svg';
  for (const name of ['brand/x-logo.svg',icon]) {
    for (const q of ['"', "'", '']) {
      const css = 'mask:url(' + q + '/' + name + '?dpl=abc#logo' + q + ')';
      const result = localCss(css,assets);
      assert.equal(result,css.replace('/'+name,'/vps/assets/'+name));
      assert.equal(localCss(result,assets),result);
    }
  }
  assert.deepEqual([...assets],['brand/x-logo.svg',icon]);
  assert.throws(()=>localCss('url(/vps-assets/_next/static/brand/private.svg)',assets));
});

test('VPS brand images are local and limited to public asset names', () => {
  const assets = new Set();
  for (const name of ['ppflight.svg', 'providers/jtti/icon.ico', 'providers/vmiss/icon.png', 'providers/dmit/logo.svg']) {
    const url = '/vps-assets/' + name;
    assert.equal(localCss('url('+url+')',assets),'url(/vps/assets'+url+')');
    assert.ok(assets.has(url.slice(1)));
  }
  for (const name of ['private.png','logo.html','icon.svg.js','icon.webp'])
    assert.throws(()=>localCss('url(/vps-assets/providers/jtti/'+name+')',assets));
});

test('PPFlight icon is local and other provider assets still require review', () => {
  const assets = new Set();
  const base = 'https://huarun.win/vps/ppflight';
  assert.equal(assetPath('/vps-assets/ppflight.svg', base, assets), '/vps/assets/vps-assets/ppflight.svg');
  for (const name of ['other.svg', 'ppflight.js', 'ppflightXsvg']) {
    assert.throws(() => assetPath('/vps-assets/' + name, base, assets), /Unexpected asset/);
  }
  assert.deepEqual([...assets], ['vps-assets/ppflight.svg']);
});
