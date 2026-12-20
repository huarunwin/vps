import {appendFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {site} from './routes.mjs';

const source = 'huarunwin/vps';
const {GITHUB_SHA:rendererSha,GITHUB_OUTPUT,GH_TOKEN} = process.env;
async function api(repo,path) {
  const res=await fetch('https://api.github.com/repos/'+repo+'/git/'+path,{
    headers:{Authorization:'Bearer '+GH_TOKEN},redirect:'error',signal:AbortSignal.timeout(20000)});
  if (!res.ok) throw Error('Cannot read '+repo+' '+res.status);
  return res.json();
}
const head = async ref => (await api(source,'ref/heads/'+ref)).object.sha;
const mirrorSha=await head('codex/vps-snapshot');
if (!/^[a-f0-9]{40}$/.test(mirrorSha) || await head('main')!==rendererSha) throw Error('Invalid or outdated revision');
const tree = await api(source,'trees/'+mirrorSha);
if (tree.truncated || tree.tree.length!==6) throw Error('Unexpected data tree');
const inputs = tree.tree.filter(entry=>['vps','vps.html','vps-assets','apple-touch-icon.png','favicon.svg','brand'].includes(entry.path));
for (const path of ['vps','vps.html','vps-assets','brand','favicon.svg','apple-touch-icon.png']) if (!inputs.some(entry=>entry.path===path)) throw Error('Missing '+path);
const key = createHash('sha256').update(JSON.stringify(inputs.map(({path,sha})=>[path,sha]))).digest('hex');
const res = await fetch(site+'/vps/version.json?check='+Date.now(),{redirect:'error',signal:AbortSignal.timeout(20000)});
if (!res.ok && res.status!==404) throw Error('Live status '+res.status);
const live=res.ok ? await res.json() : null;
const changed=live?.snapshotSha!==mirrorSha || live?.mirrorSha!==mirrorSha || live?.rendererSha!==rendererSha || live?.inputKey!==key || live?.source!==source;
await appendFile(GITHUB_OUTPUT,'mirror='+mirrorSha+'\nkey='+key+'\nchanged='+changed+'\n');
console.log(mirrorSha,changed?'updated input':'already published');
