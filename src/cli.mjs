#!/usr/bin/env node
/*
 * ============================================================
 * FILE: cli.mjs
 * PURPOSE: Implements Boot Inspector's command-line interface and coordinates validation, persistence, report generation, and local serving.
 * ============================================================
 */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { collectDemo, collectPlatform } from "./adapters.mjs";
import { recommendations, summarizeBoots } from "./normalize.mjs";
import { BootStore } from "./store.mjs";
import { bootDashboardHtml } from "./dashboard.mjs";
const usage=`Boot Inspector — local diagnostic snapshots; never an optimizer\n\nUsage:\n  boot-inspector collect [--demo] [--db PATH]\n  boot-inspector report [--db PATH]\n  boot-inspector history [--db PATH]\n  boot-inspector export --format json|csv|html --out PATH [--db PATH]`;
function parse(args){const values=new Map(),flags=new Set();for(let i=0;i<args.length;i+=1){if(args[i]==="--demo"){flags.add("--demo");continue;}const [key,inline]=args[i].split("=",2);if(key.startsWith("--"))values.set(key,inline??args[++i]);}return{values,flags};}const get=(o,k,f)=>o.values.get(k)??f;const print=value=>process.stdout.write(`${JSON.stringify(value,null,2)}\n`);function toCsv(rows){const keys=["id","observed_at","booted_at","duration_seconds","source"];return [keys.join(","),...rows.map(row=>keys.map(key=>JSON.stringify(row[key]??"")).join(","))].join("\n");}
async function main(){const [command,...args]=process.argv.slice(2);if(!command||command==="help"||command==="--help")return process.stdout.write(`${usage}\n`);const input=parse(args),dbPath=resolve(get(input,"--db","boot-inspector.sqlite"));await mkdir(dirname(dbPath),{recursive:true});const store=new BootStore(dbPath);try{if(command==="collect"){const result=input.flags.has("--demo")?{boot:await collectDemo(resolve("fixtures/demo-boot.json")),warning:null}:await collectPlatform();if(!result.boot)return print({warning:result.warning,stored:false});const id=store.add(result.boot);return print({id,stored:true,boot:result.boot,warning:result.warning});}const history=store.history(),summary=summarizeBoots(history),contributors=store.contributors(),report={history,summary,contributors,recommendations:recommendations(summary,contributors)};if(command==="history")return print(history);if(command==="report")return print({summary,contributors,recommendations:report.recommendations});if(command==="export"){const format=get(input,"--format","json"),out=resolve(get(input,"--out",`boot-history.${format}`));await mkdir(dirname(out),{recursive:true});await writeFile(out,format==="csv"?`${toCsv(history)}\n`:format==="html"?bootDashboardHtml(report):`${JSON.stringify(history,null,2)}\n`);return print({output:out,format,records:history.length});}throw new Error(`Unknown command: ${command}`);}finally{store.close();}}
main().catch(error=>{process.stderr.write(`Error: ${error.message}\n`);process.exitCode=1;});
