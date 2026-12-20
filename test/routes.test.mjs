import { test } from 'node:test';
import assert from 'node:assert/strict';
import {site,primary,target,resource} from '../src/routes.mjs';
test('directory routing keeps navigation and actions distinct',()=>{
  const base=primary+'/vps';
  for (const path of ['/vps','/vps/dmit','/jichang','/wiki']) {
    assert.equal(target(path+'?q=2#section',base),site+path+'/?q=2#section');
    assert.equal(target(site+path+'/',base),site+path+'/');
  }
  for (const path of ['/vps2','/download','/account']) assert.equal(target(path,base),primary+path);
  assert.equal(target('https://example.org/?a=1',base),'https://example.org/?a=1');
});
test('only catalog resources are scoped to the project',()=>{
  for (const path of ['/brand/icons.svg#theme','/_next/static/vps-catalog/a.json','/vps-assets/catalog/a.json'])
    assert.equal(resource(path,site),'/vps/assets'+path);
  for (const path of ['/api/','/vps/','https://example.org/brand/x.svg','/vps/assets/brand/x.svg'])
    assert.equal(resource(path,site),null);
});
