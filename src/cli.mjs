#!/usr/bin/env node
import { mkdir, writeFile, stat, lstat, rename, rm } from "node:fs/promises";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { collectDemo, collectPlatform } from "./adapters.mjs";
import { recommendations, summarizeBoots } from "./normalize.mjs";
import { BootStore } from "./store.mjs";
import { bootDashboardHtml } from "./dashboard.mjs";
const usage=`Boot Inspector — local diagnostic snapshots; never an optimizer\n\nUsage:\n  boot-inspector collect [--demo] [--db PATH]\n  boot-inspector report [--db PATH]\n  boot-inspector history [--db PATH]\n  boot-inspector export --format json|csv|html --out PATH [--db PATH]`;
const fixture=fileURLToPath(new URL("../fixtures/demo-boot.json",import.meta.url));
const formats=new Set(['json','csv','html']);
const allowed = { collect: new Set(['--demo','--db']), history: new Set(['--db']), report: new Set(['--db']), export: new Set(['--db','--format','--out']) };
function parse(command,args) {
  const options=new Map();
  for(let i=0;i<args.length;i++) {
    const arg=args[i], sep=arg.indexOf('=');
    const key=sep<0?arg:arg.slice(0,sep), inline=sep<0?null:arg.slice(sep+1);
    if(!allowed[command].has(key)||options.has(key)) throw new Error(`Unknown or duplicate option: ${key}`);
    if(key==='--demo') {if(inline!==null)throw new Error('--demo does not accept a value');options.set(key,true);continue;}
    const value=inline??args[++i];if(!value||value.startsWith('--'))throw new Error(`Missing value for ${key}`);
    options.set(key,value);
  }
  return options;
}
const print=value=>process.stdout.write(`${JSON.stringify(value,null,2)}\n`);
function csvCell(value) {
  if(typeof value==='number')return String(value);
  let s=String(value??'');
  // Keep text cells literal when a CSV is opened in a spreadsheet.
  if(/^[\s\uFEFF]*[=+@-]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;
  return `"${s.replace(/"/g,'""')}"`;
}
function toCsv(rows){const keys=["id","observed_at","booted_at","duration_seconds","source"];return [keys.join(","),...rows.map(row=>keys.map(key=>csvCell(row[key])).join(","))].join("\r\n");}
async function statIfExists(path,fn=stat){try{return await fn(path)}catch(e){if(e.code==='ENOENT')return null;throw e;}}
async function ensureDifferentOutput(dbPath,out){
  if(dbPath===out)throw new Error('Export path must not be the database path.');
  const [dbFile,outFile,link]=await Promise.all([statIfExists(dbPath),statIfExists(out),statIfExists(out,lstat)]);
  if(link?.isSymbolicLink())throw new Error('Export path must not be a symbolic link.');
  if(dbFile&&outFile&&dbFile.dev===outFile.dev&&dbFile.ino===outFile.ino)throw new Error('Export path refers to the database.');
  if(outFile&&!outFile.isFile())throw new Error('Export path must be a regular file.');
}
async function exportAtomic(dbPath,out,content){
  await ensureDifferentOutput(dbPath,out);
  await mkdir(dirname(out),{recursive:true});
  const temp=join(dirname(out),`.boot-export-${randomUUID()}.tmp`);
  try{await writeFile(temp,content,{flag:'wx',mode:0o600});await ensureDifferentOutput(dbPath,out);await rename(temp,out);}finally{await rm(temp,{force:true});}
}
async function main(){
  const [command,...args]=process.argv.slice(2);
  if(!command||command==='help'||command==='--help')return process.stdout.write(`${usage}\n`);
  if(!Object.hasOwn(allowed,command))throw new Error(`Unknown command: ${command}`);
  const input=parse(command,args),dbPath=resolve(input.get('--db')??'boot-inspector.sqlite');
  const format=input.get('--format')??'json';
  const out=command==='export'?resolve(input.get('--out')??`boot-history.${format}`):null;
  if(out){if(!formats.has(format))throw new Error(`Unsupported export format: ${format}`);await ensureDifferentOutput(dbPath,out);}
  await mkdir(dirname(dbPath),{recursive:true});
  const store=new BootStore(dbPath);
  try{
    if(command==='collect'){
      const result=input.has('--demo')?{boot:await collectDemo(fixture),warning:null}:await collectPlatform();
      if(!result.boot)return print({warning:result.warning,stored:false});
      const id=store.add(result.boot);return print({id,stored:true,boot:result.boot,warning:result.warning});
    }
    const history=store.history(),summary=summarizeBoots(history),contributors=store.contributors(),report={history,summary,contributors,recommendations:recommendations(summary,contributors)};
    if(command==='history')return print(history);
    if(command==='report')return print({summary,contributors,recommendations:report.recommendations});
    await exportAtomic(dbPath,out,format==='csv'?`${toCsv(history)}\r\n`:format==='html'?bootDashboardHtml(report):`${JSON.stringify(history,null,2)}\n`);
    return print({output:out,format,records:history.length});
  }finally{store.close();}
}
main().catch(error=>{process.stderr.write(`Error: ${error.message}\n`);process.exitCode=1;});
