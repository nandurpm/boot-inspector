export const SLOW_BOOT_SECONDS = 90;
const UNIT_SECONDS = { d: 86400, h: 3600, min: 60, s: 1, ms: 0.001, us: 0.000001, "µs": 0.000001 };
export function parseDuration(text) {
  const input = String(text).trim();
  const token = /([0-9]+(?:\.[0-9]+)?)\s*(min|ms|us|µs|d|h|s)/gy;
  let offset = 0, total = 0, parts = 0;
  while (offset < input.length) {
    while (/\s/.test(input[offset] || "")) offset++;
    if (offset >= input.length) break;
    token.lastIndex = offset;
    const match = token.exec(input);
    if (!match) return null;
    total += Number(match[1]) * UNIT_SECONDS[match[2]];
    offset = token.lastIndex;
    parts++;
  }
  return parts && Number.isFinite(total) ? total : null;
}
export function parseSystemdTime(text) {
  const match = String(text).match(/Startup finished in\s+([^\r\n]+)$/im);
  if (!match) return null;
  const line = match[1].trim().replace(/\.$/, "");
  // systemd may print both the component sum and its already-calculated total.
  if (line.includes("=")) return parseDuration(line.slice(line.lastIndexOf("=") + 1));
  const pieces = line.split("+").map(part => parseDuration(part.replace(/\s*\([^)]*\)\s*$/, "")));
  return pieces.every(part => part !== null) ? pieces.reduce((sum, part) => sum + part, 0) : null;
}
function measuredSeconds(value) {
  if (typeof value !== "number" && !(typeof value === "string" && value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= 36000 ? n : null;
}
export function normalizeBoot(raw, source = "unknown") {
  const durationSeconds = measuredSeconds(raw?.durationSeconds);
  if (durationSeconds === null) throw new Error("Boot duration is malformed.");
  const observedAt = raw.observedAt ?? new Date().toISOString();
  const bootedAt = raw.bootedAt ?? null;
  if (typeof observedAt !== "string" || !Number.isFinite(Date.parse(observedAt)) ||
      (bootedAt !== null && (typeof bootedAt !== "string" || !Number.isFinite(Date.parse(bootedAt))))) {
    throw new Error("Boot timestamp is malformed.");
  }
  const contributors = Array.isArray(raw.contributors) ? raw.contributors.flatMap(item => {
    if (!item || typeof item.name !== "string" || !item.name.trim()) return [];
    const seconds = measuredSeconds(item.seconds);
    return seconds === null ? [] : [{ name: item.name, seconds, category: typeof item.category === "string" ? item.category : "startup item" }];
  }) : [];
  return { observedAt, bootedAt, durationSeconds, source, contributors };
}
export function summarizeBoots(records, threshold = SLOW_BOOT_SECONDS) { const durations = records.map(record => record.duration_seconds).filter(Number.isFinite); if (!durations.length) return { count: 0, averageSeconds: null, medianSeconds: null, slowCount: 0, threshold }; const sorted = [...durations].sort((a,b)=>a-b), midpoint = Math.floor(sorted.length/2); return { count: durations.length, averageSeconds: durations.reduce((a,b)=>a+b,0)/durations.length, medianSeconds: sorted.length % 2 ? sorted[midpoint] : (sorted[midpoint-1]+sorted[midpoint])/2, slowCount: durations.filter(value=>value>=threshold).length, threshold }; }
export function recommendations(summary, contributors) { const result = []; if (!summary.count) return [{ level:"info", message:"Collect one or more snapshots before drawing a comparison." }]; if (summary.slowCount) result.push({ level:"review", message:`${summary.slowCount} recorded boot(s) met the ${summary.threshold}-second review threshold. Compare repeated patterns before changing anything.` }); const slowest = [...contributors].sort((a,b)=>b.seconds-a.seconds)[0]; if (slowest?.seconds >= 10) result.push({ level:"review", message:`Review ${slowest.name} (${slowest.seconds.toFixed(1)} s) as an observation only; this tool never disables it.` }); if (!result.length) result.push({ level:"info", message:"No recorded boot met the review threshold. Continue collecting snapshots for a meaningful baseline." }); return result; }
