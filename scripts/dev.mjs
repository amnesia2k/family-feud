// Dev runner: starts the game server and restarts it when server or shared
// rules code changes. (Pages and components hot-reload through Next.js.)
//
// Not `node --watch`: that flag is inherited by the worker processes Next.js
// spawns, which then fail with "Unexpected response from worker".

import { spawn } from "node:child_process";
import { watch } from "node:fs";

const args = ["--disable-warning=ExperimentalWarning", "server/index.ts", ...process.argv.slice(2)];
let child = null;
let pending = null;
let restarting = false;

function start() {
  child = spawn(process.execPath, args, { stdio: "inherit", env: process.env });
  child.on("exit", (code) => {
    if (restarting) return;
    console.log(`\n✕ Server stopped (exit ${code}). Fix the error and save a file to restart.`);
  });
}

function restart(file) {
  clearTimeout(pending);
  pending = setTimeout(() => {
    console.log(`\n↻ ${file} changed. Restarting the server…`);
    if (child && child.exitCode === null) {
      restarting = true;
      child.once("exit", () => {
        restarting = false;
        start();
      });
      child.kill();
    } else {
      start();
    }
  }, 250);
}

for (const dir of ["server", "src/shared"]) {
  watch(dir, { recursive: true }, (_event, file) => {
    if (file && /\.ts$/.test(file) && !/\.test\.ts$/.test(file)) restart(`${dir}/${file}`.replaceAll("\\", "/"));
  });
}

const stop = () => {
  child?.kill();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

start();
