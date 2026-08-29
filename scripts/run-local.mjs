/*
 * ============================================================
 * FILE: run-local.mjs
 * PURPOSE: Normalizes local launcher arguments and starts the appropriate Boot Inspector command or development server.
 * ============================================================
 */

import { spawn } from "node:child_process";
const child=spawn(process.execPath,["src/cli.mjs",...process.argv.slice(2)],{stdio:"inherit"});child.on("exit",code=>process.exit(code??0));
