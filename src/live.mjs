import {setTimeout as delay} from 'node:timers/promises';
import {site} from './routes.mjs';
for (let attempt=0;attempt<15;attempt++) {
  try {
    const read=async path=>{
      const res=await fetch(site+'/vps/'+path+'?verify='+Date.now(),{redirect:'error',signal:AbortSignal.timeout(8000)});
      if(!res.ok) throw Error('HTTP '+res.status);
      return res;
    };
    const live=await (await read('version.json')).json();
    if(live.source!=='huarunwin/vps' || live.snapshotSha!==process.env.MIRROR_SHA || live.rendererSha!==process.env.GITHUB_SHA || live.mirrorSha!==process.env.MIRROR_SHA ||
      live.inputKey!==process.env.INPUT_KEY || !live.pages || !live.indexes) throw Error('Waiting for current revision');
    const page=await (await read('')).text();
    if(!page.includes('/vps/reader-') || !page.includes('vps-card-link')) throw Error('Unexpected project root');
    const detail=page.match(/href="https:\/\/huarunwin\.github\.io\/vps\/([^"]+\/)" class="vps-card-link"/)?.[1];
    if(!detail || !(await (await read(detail)).text()).includes('vps-detail-view')) throw Error('Missing project detail');
    console.log(live);
    process.exit(0);
  } catch (error) { console.log(error.message); }
  await delay(6000);
}
throw Error('Project did not converge');
