import { spawn } from "node:child_process";
const child=spawn(process.execPath,["src/cli.mjs",...process.argv.slice(2)],{stdio:"inherit"});child.on("exit",code=>process.exit(code??0));
