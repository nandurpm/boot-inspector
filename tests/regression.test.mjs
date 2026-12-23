import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { normalizeBoot, parseSystemdTime } from '../src/normalize.mjs';
const cli=resolve('src/cli.mjs');
const exec=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});

test('uses the total once when systemd includes the summed duration',()=>{
  assert.equal(parseSystemdTime('Startup finished in 2.5s (kernel) + 1min 3.2s (userspace) = 1min 5.7s'),65.7);
  assert.equal(parseSystemdTime('Startup finished in 1h 2min 3.5s (userspace) = 1h 2min 3.5s'),3723.5);
  assert.equal(parseSystemdTime('Startup finished in not measured'),null);
});

test('malformed null and negative contributor durations are not stored as valid observations',()=>{
  assert.throws(()=>normalizeBoot({durationSeconds:null}),/malformed/);
  assert.throws(()=>normalizeBoot({durationSeconds:' '}),/malformed/);
  const b=normalizeBoot({durationSeconds:4,contributors:[{name:'bad',seconds:-1},{name:'valid',seconds:2},{name:'nan',seconds:'xyz'}]});
  assert.deepEqual(b.contributors,[{name:'valid',seconds:2,category:'startup item'}]);
});

test('an export cannot overwrite its source database',async()=>{
  const root=await mkdtemp(join(tmpdir(),'boot-reg-'));try{
    const db=join(root,'boot.sqlite');assert.equal(exec('collect','--demo','--db',db).status,0);
    const before=await readFile(db);const r=exec('export','--format','csv','--out',db,'--db',db);
    assert.notEqual(r.status,0);assert.deepEqual(await readFile(db),before);
  }finally{await rm(root,{recursive:true,force:true})}
});

import { createDemoServer } from '../src/render.mjs';
import { BootStore } from '../src/store.mjs';
import { link, symlink } from 'node:fs/promises';
import { once } from 'node:events';

test('invalid CLI arguments have no filesystem effects',async()=>{
  const root=await mkdtemp(join(tmpdir(),'boot-invalid-'));try{
    const db=join(root,'boot.sqlite');assert.notEqual(exec('export','--format','exe','--db',db).status,0);
    await assert.rejects(readFile(db),{code:'ENOENT'});assert.notEqual(exec('report','--db',db,'--unknown').status,0);
    await assert.rejects(readFile(db),{code:'ENOENT'});
  }finally{await rm(root,{recursive:true,force:true})}
});

test('storage transaction rolls back a partially invalid snapshot',async()=>{
  const root=await mkdtemp(join(tmpdir(),'boot-atomic-'));const store=new BootStore(join(root,'boot.sqlite'));
  try{const valid=normalizeBoot({durationSeconds:20,contributors:[{name:'demo',seconds:3}]});assert.throws(()=>store.add({...valid,contributors:[...valid.contributors,{name:null,seconds:2,category:'invalid'}]}));assert.equal(store.history().length,0);assert.equal(store.contributors().length,0);}finally{store.close();await rm(root,{recursive:true,force:true})}
});

test('export rejects aliases to the database and renders proper CSV literal cells',async()=>{
  const root=await mkdtemp(join(tmpdir(),'boot-export-'));try{
    const db=join(root,'boot.sqlite'),alias=join(root,'alias.csv'),sym=join(root,'sym.csv'),out=join(root,'out.csv');
    const store=new BootStore(db);store.add(normalizeBoot({durationSeconds:7},'=1+2,"quoted"'));store.close();
    const before=await readFile(db);await link(db,alias);const aliases=[alias];try{await symlink(db,sym);aliases.push(sym)}catch(e){if(e.code!=="EPERM"&&e.code!=="EACCES")throw e;}
    for(const target of aliases)assert.notEqual(exec('export','--format','csv','--out',target,'--db',db).status,0);
    assert.deepEqual(await readFile(db),before);assert.equal(exec('export','--format','csv','--out',out,'--db',db).status,0);
    const csv=await readFile(out,'utf8');assert.match(csv,/"'=1\+2,""quoted"""\r\n/);
  }finally{await rm(root,{recursive:true,force:true})}
});

test('hosted demo serves only the synthetic fixture and no report assets',async()=>{
  const server=await createDemoServer();server.listen(0,'127.0.0.1');await once(server,'listening');
  try{const base=`http://127.0.0.1:${server.address().port}`;const response=await fetch(base);assert.equal(response.status,200);const body=await response.text();assert.match(body,/demo-indexer/);assert.match(body,/Boot Inspector/);
    for(const path of ['/demo.sqlite','/private.html','/reports/demo-dashboard.html'])assert.equal((await fetch(base+path)).status,404);
    assert.equal((await fetch(base,{method:'POST'})).status,405);const head=await fetch(base,{method:'HEAD'});assert.equal(head.status,200);assert.equal(await head.text(),'');
  }finally{await new Promise(resolve=>server.close(resolve));}
});

import { parseSystemdBlame } from '../src/adapters.mjs';
test('systemd contributors support minute, second, and millisecond durations',()=>{
  const entries=parseSystemdBlame('1min 3.2s timed.service\n  23ms fast.service\n  3s normal.service\ninvalid');
  assert.deepEqual(entries.map(x=>[x.name,x.seconds]),[['timed.service',63.2],['fast.service',0.023],['normal.service',3]]);
});
