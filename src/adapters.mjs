import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { normalizeBoot, parseSystemdTime, parseDuration } from "./normalize.mjs";
const run = promisify(execFile);
const safeOptions={timeout:10000,maxBuffer:1024*1024};
const systemdOptions={...safeOptions,env:{...process.env,LC_ALL:'C'}};
export function parseSystemdBlame(text) {
  return String(text).split(/\r?\n/).map(line=>{
    const match=line.trim().match(/^((?:[0-9]+(?:\.[0-9]+)?\s*(?:min|ms|us|µs|d|h|s)\s*)+)\s+(.+)$/);
    const seconds=match?parseDuration(match[1]):null;
    return seconds!==null?{name:match[2],seconds,category:'systemd service'}:null;
  }).filter(Boolean).slice(0,10);
}
export async function collectLinux() {
  const stat=await readFile('/proc/stat','utf8');
  const btime=Number(stat.match(/^btime\s+(\d+)/m)?.[1]);
  const {stdout}=await run('systemd-analyze',['time'],systemdOptions);
  const durationSeconds=parseSystemdTime(stdout);
  if(durationSeconds===null)throw new Error('systemd startup duration was not exposed');
  let contributors=[],warning=null;
  try {const {stdout:blame}=await run('systemd-analyze',['blame','--no-pager'],systemdOptions);contributors=parseSystemdBlame(blame);}
  catch {warning='Boot duration was available, but systemd startup contributor data was not exposed.';}
  const boot=normalizeBoot({durationSeconds,bootedAt:btime?new Date(btime*1000).toISOString():null,contributors},'linux');
  return warning?{...boot,contributorWarning:warning}:boot;
}
export async function collectWindows() { const command = "$os=Get-CimInstance Win32_OperatingSystem; [pscustomobject]@{bootedAt=$os.LastBootUpTime.ToUniversalTime().ToString('o');durationSeconds=$null;contributors=@()} | ConvertTo-Json"; const { stdout } = await run("powershell.exe", ["-NoProfile","-Command",command],safeOptions); const raw = JSON.parse(stdout); throw new Error(`Windows uptime was found (${raw.bootedAt}), but precise boot duration needs Diagnostics-Performance event access and is not exposed by this safe adapter.`); }
export async function collectMacos() { throw new Error("macOS can expose boot time, but this safe adapter does not infer a precise startup duration or startup contribution timeline."); }
export async function collectPlatform(platform = process.platform) {
  try {
    if(platform==='linux'){const {contributorWarning,...boot}=await collectLinux();return {boot,warning:contributorWarning??null};}
    if(platform==='win32')return {boot:await collectWindows(),warning:null};
    if(platform==='darwin')return {boot:await collectMacos(),warning:null};
    return {boot:null,warning:`Boot collection is not implemented for ${platform}. Use --demo to explore the diagnostic workflow.`};
  }catch(error){return {boot:null,warning:error instanceof Error?error.message:'Boot adapter failed.'};}
}
export async function collectDemo(path) { return normalizeBoot(JSON.parse(await readFile(path,"utf8")), "demo"); }
