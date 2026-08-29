/*
 * ============================================================
 * FILE: boot.test.mjs
 * PURPOSE: Exercises Boot Inspector's domain behavior, validation, persistence, reporting, and safety boundaries with the Node.js test runner.
 * ============================================================
 */

import assert from "node:assert/strict";import { mkdtemp,rm } from "node:fs/promises";import { tmpdir } from "node:os";import { join } from "node:path";import test from "node:test";import { collectPlatform } from "../src/adapters.mjs";import { normalizeBoot,parseSystemdTime,recommendations,summarizeBoots } from "../src/normalize.mjs";import { BootStore } from "../src/store.mjs";
import { bootDashboardHtml } from "../src/dashboard.mjs";
test("parses systemd boot durations",()=>{assert.equal(parseSystemdTime("Startup finished in 2.5s (kernel) + 1min 3.2s (userspace)."),65.7);});
test("normalizes duration and rejects malformed data",()=>{assert.equal(normalizeBoot({durationSeconds:10}).durationSeconds,10);assert.throws(()=>normalizeBoot({durationSeconds:-1}),/malformed/);});
test("calculates slow boot thresholds and recommendations",()=>{const summary=summarizeBoots([{duration_seconds:60},{duration_seconds:120}]);assert.equal(summary.slowCount,1);assert.match(recommendations(summary,[{name:"indexer",seconds:14}])[0].message,/review/i);});
test("persists history and contributors locally",async()=>{const root=await mkdtemp(join(tmpdir(),"boot-")),path=join(root,"history.sqlite"),store=new BootStore(path);store.add(normalizeBoot({durationSeconds:95,contributors:[{name:"demo",seconds:12}]}));assert.equal(store.history().length,1);assert.equal(store.contributors().length,1);store.close();await rm(root,{recursive:true,force:true});});
test("unsupported systems return a safe explanation",async()=>{const result=await collectPlatform("freebsd");assert.equal(result.boot,null);assert.match(result.warning,/not implemented/);});
test("HTML dashboard embeds history, diagnostic search, and severity filters",()=>{const html=bootDashboardHtml({history:[{observed_at:"2026-01-01T00:00:00.000Z",duration_seconds:95,source:"demo"}],summary:{count:1,averageSeconds:95,medianSeconds:95,slowCount:1,threshold:90},contributors:[{name:"demo-indexer",seconds:12,category:"startup item"}],recommendations:[{level:"review",message:"Compare data."}]});assert.match(html,/Boot Inspector/);assert.match(html,/id="source-filter"/);assert.match(html,/id="duration-filter"/);assert.match(html,/id="event-search"/);assert.match(html,/id="severity-filter"/);assert.match(html,/demo-indexer/);assert.match(html,/boot-data/);});
