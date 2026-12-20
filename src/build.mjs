import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, readdir, lstat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { parse, parseFragment, serialize } from 'parse5';
import { site, primary, resource, target } from './routes.mjs';

const [source, out, mirrorSha, rendererSha] = process.argv.slice(2);
if (![mirrorSha,rendererSha].every(v => /^[a-f0-9]{40}$/.test(v))) throw Error('Expected two full revisions');
const digest = data => createHash('sha256').update(data).digest('hex');
const read = async name => {
  const file = join(source,name);
  if (!(await lstat(file)).isFile()) throw Error('Unexpected input ' + name);
  return readFile(file);
};
await mkdir(out,{recursive:true});
if ((await readdir(out)).length) throw Error('Expected an empty output');
const hashes = [];
async function put(name, bytes) {
  const file = join(out,name);
  await mkdir(dirname(file),{recursive:true});
  await writeFile(file,bytes,{flag:'wx'});
  hashes.push(digest(bytes) + '  ' + name);
}
const routes = new Map([['/vps','vps.html']]);
for (const item of await readdir(join(source,'vps'),{recursive:true,withFileTypes:true})) {
  if (item.isSymbolicLink()) throw Error('Unexpected symlink');
  if (item.isDirectory()) continue;
  const file = join(item.parentPath,item.name).slice(join(source,'vps').length+1);
  if (!/^[\w-]+(?:\/[\w-]+)*\.html$/.test(file)) throw Error('Invalid public path ' + file);
  routes.set('/vps/' + file.slice(0,-5),'vps/' + file);
}
const layouts = new Map(), assets = new Set(), links = new Set();
const runtime = '(' + 'function(){\n' + (await readFile(new URL('./routes.mjs',import.meta.url),'utf8')).replace(/^export /gm,'') +
  '\n' + await readFile(new URL('./reader.js',import.meta.url),'utf8') + '\n})();';
const runtimeName = 'reader-' + digest(runtime).slice(0,16) + '.js';
await put(runtimeName,runtime);
function local(raw,base) {
  const path = resource(raw,base);
  if (!path) return raw;
  const file = path.slice('/vps/assets/'.length).split(/[?#]/)[0];
  if (!/^(?:(?:vps-assets\/)?_next\/static\/(?:chunks|css)\/[\w.-]+\.(?:js|css)|brand\/[\w-]+\.svg|favicon\.svg|apple-touch-icon\.png)$/.test(file) ||
      /(?:master|admin)[.-]/i.test(file)) throw Error('Unexpected asset ' + file);
  assets.add(file);
  return path;
}
for (const [route,file] of routes) {
  let raw = (await read(file)).toString();
  const canonical = primary + route;
  const slots = [];
  for (const [marker,slot,id] of raw.matchAll(/<!--hrw-layout-v1:(nav|footer):([a-f0-9]{64})-->/g)) {
    if (!layouts.has(id)) {
      const fragment = (await read('_reader/shell/'+id+'.html')).toString();
      if (digest(fragment) !== id || /<(script|main|iframe|form)\b/i.test(fragment)) throw Error('Invalid layout');
      layouts.set(id,fragment);
    }
    raw = raw.replace(marker,()=>layouts.get(id));
    slots.push(slot);
  }
  if (raw.includes('<!--hrw-layout-') || (slots.length && slots.join() !== 'nav,footer')) throw Error('Missing layout');
  const doc = parse(raw);
  const compact = !raw.includes('.rsc.push(') && !raw.includes('__VINEXT_RSC_CHUNKS__.push(');
  let head, valid = false, main = false;
  function visit(parent) {
    if (!parent.childNodes) return;
    parent.childNodes = parent.childNodes.filter(node => {
      const tag = node.tagName;
      if (!tag) return true;
      const attr = key => node.attrs.find(a=>a.name===key)?.value;
      if (tag === 'base') return false;
      if (tag === 'main') main = true;
      if (tag === 'head') head = node;
      if (tag === 'html' && compact) node.attrs.push({name:'data-pages-static',value:''});
      if (compact && ((tag === 'script' && attr('type') === 'module') || (tag === 'link' && attr('rel') === 'modulepreload'))) return false;
      if (tag === 'link' && attr('rel') === 'canonical') valid = attr('href') === canonical;
      for (const a of node.attrs) {
        if (tag === 'a' && a.name === 'href') {
          a.value = target(a.value,canonical);
          if (a.value.startsWith(site+'/vps/')) links.add(new URL(a.value).pathname.slice(0,-1));
        } else if (a.name === 'src' || a.name === 'href' || (tag === 'meta' && a.name === 'content' && a.value.startsWith(primary+'/')))
          a.value = local(a.value,canonical);
      }
      visit(node);
      return true;
    });
  }
  visit(doc);
  if (!valid || !main || !head) throw Error('Invalid document ' + route);
  const prefix = parseFragment('<base href="'+site+route+'"><meta http-equiv="Content-Security-Policy" content="connect-src \u0027self\u0027; object-src \u0027none\u0027; form-action https://huarun.win"><script src="/vps/'+runtimeName+'"></script>');
  head.childNodes.unshift(...prefix.childNodes);
  await put(route.slice(5) + (route === '/vps' ? '' : '/')+'index.html',serialize(doc));
}
for (const route of links) if (!routes.has(route)) throw Error('Unknown page: '+route);
let count = 0, plans = [];
const dir = [...assets].some(s=>s.startsWith('vps-assets/')) ? 'vps-assets/catalog' : '_next/static/vps-catalog';
for (const file of await readdir(join(source,dir))) {
  const bytes = await read(dir+'/'+file);
  if (file !== 'catalog-'+digest(bytes)+'.json') throw Error('Invalid catalog '+file);
  const list = JSON.parse(bytes).plans;
  if (!Array.isArray(list)) throw Error('Invalid plans');
  if (list.length > plans.length) plans = list;
  count++;
  await put('assets/'+dir+'/'+file,bytes);
}
if (!plans.length) throw Error('Empty catalog');
for (const plan of plans) if (!routes.has('/vps/'+(plan.provider === 'usvps24' ? 'ganbeiyun' : plan.provider)+'/'+plan.slug)) throw Error('Missing plan '+plan.slug);
for (const file of assets) {
  let bytes = await read(file);
  if (file.endsWith('.css')) bytes = bytes.toString().replace(/url\((['"]?)(\/brand\/[\w-]+\.svg)\1\)/g,(_,q,url)=>'url('+local(url,primary)+')');
  if (file.endsWith('.js')) {
    for (const [,name] of bytes.toString().matchAll(/(?:from\s*|import\s*\(?\s*)["'\x60]\.\/([\w.-]+\.js)["'\x60]/g)) {
      if (!/(?:master|admin)[.-]/i.test(name)) assets.add(dirname(file)+'/'+name);
    }
  }
  await put('assets/'+file,bytes);
}
if (!routes.has('/vps/ganbeiyun')) throw Error('Missing legacy target');
await put('usvps24/index.html','<!doctype html><meta charset="utf-8"><script>location.replace("/vps/ganbeiyun/"+location.search+location.hash)</script><a href="/vps/ganbeiyun/">干杯Cloud</a>');
const manifest = hashes.sort().join('\n')+'\n';
await put('files.sha256',manifest);
const receipt = {inputKey:process.env.INPUT_KEY,source:'huarunwin/huarunwin-static',mirrorSha,rendererSha,content:digest(manifest),pages:routes.size,plans:plans.length,indexes:count,assets:assets.size};
await put('version.json',JSON.stringify(receipt)+'\n');
console.log(receipt);
