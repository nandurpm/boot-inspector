/*
 * ============================================================
 * FILE: adapters.mjs
 * PURPOSE: Collects supported platform observations for Boot Inspector and provides explicit safe fallbacks where collection is unavailable.
 * ============================================================
 */

import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { normalizeBoot, parseSystemdTime } from "./normalize.mjs";
const run = promisify(execFile);
export async function collectLinux() { const stat = await readFile("/proc/stat", "utf8"); const btime = Number(stat.match(/^btime\s+(\d+)/m)?.[1]); const { stdout } = await run("systemd-analyze", ["time"]); const durationSeconds = parseSystemdTime(stdout); if (!durationSeconds) throw new Error("systemd startup duration was not exposed"); const { stdout: blame } = await run("systemd-analyze", ["blame", "--no-pager"]); const contributors = blame.split(/\r?\n/).slice(0, 10).map(line => { const match = line.trim().match(/^([\d.]+)s\s+(.+)$/); return match ? { name: match[2], seconds: Number(match[1]), category: "systemd service" } : null; }).filter(Boolean); return normalizeBoot({ durationSeconds, bootedAt: btime ? new Date(btime * 1000).toISOString() : null, contributors }, "linux"); }
export async function collectWindows() { const command = "$os=Get-CimInstance Win32_OperatingSystem; [pscustomobject]@{bootedAt=$os.LastBootUpTime.ToUniversalTime().ToString('o');durationSeconds=$null;contributors=@()} | ConvertTo-Json"; const { stdout } = await run("powershell.exe", ["-NoProfile","-Command",command]); const raw = JSON.parse(stdout); throw new Error(`Windows uptime was found (${raw.bootedAt}), but precise boot duration needs Diagnostics-Performance event access and is not exposed by this safe adapter.`); }
export async function collectMacos() { throw new Error("macOS can expose boot time, but this safe adapter does not infer a precise startup duration or startup contribution timeline."); }
export async function collectPlatform(platform = process.platform) { try { if (platform === "linux") return { boot: await collectLinux(), warning: null }; if (platform === "win32") return { boot: await collectWindows(), warning: null }; if (platform === "darwin") return { boot: await collectMacos(), warning: null }; return { boot: null, warning: `Boot collection is not implemented for ${platform}. Use --demo to explore the diagnostic workflow.` }; } catch (error) { return { boot: null, warning: error instanceof Error ? error.message : "Boot adapter failed." }; } }
export async function collectDemo(path) { return normalizeBoot(JSON.parse(await readFile(path,"utf8")), "demo"); }
