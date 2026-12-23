import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
for (const directory of ['src','scripts','tests']) {
  for (const file of readdirSync(directory).filter(name=>name.endsWith('.mjs'))) {
    const result=spawnSync(process.execPath,['--check',join(directory,file)],{stdio:'inherit'});
    if(result.status!==0){process.exitCode=1;break;}
  }
}
