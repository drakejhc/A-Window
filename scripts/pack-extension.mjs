// Packs "A Window for Claude", a one-click extension for the Claude desktop app (an MCP Bundle, .mcpb). It is the
// same MCP server the Settings line starts (electron/mcp.cjs), run by Claude's own Node, so the plan is still read
// and changed through the running app's local bridge: nothing leaves the computer. The tool list in the manifest
// is read from mcp.cjs so the two can't drift apart. Output: build/A-Window-for-Claude.mcpb, which the installers
// carry (see "extraResources" in package.json) and Settings → Use with Claude opens in Claude.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const { TOOLS } = require("../electron/mcp.cjs");
const { version } = JSON.parse(readFileSync("package.json", "utf8"));

const stage = path.join("build", "extension");
const out = path.join("build", "A-Window-for-Claude.mcpb");
rmSync(stage, { recursive: true, force: true });
mkdirSync(path.join(stage, "server"), { recursive: true });
copyFileSync("electron/mcp.cjs", path.join(stage, "server", "mcp.cjs"));
copyFileSync("build/icon.png", path.join(stage, "icon.png"));

const manifest = {
  manifest_version: "0.3",
  name: "a-window",
  display_name: "A Window",
  version,
  description: "Let Claude read and change your A Window planner: see your day, add tasks and events, move or check things off, and replan.",
  long_description:
    "Connects Claude to the A Window planner on this computer. Claude can see your plan and add, move, update, complete and delete tasks and events, find free time and replan your day. A Window must be open (it can sit in the tray) with Settings → Use with Claude switched on. Every change shows in A Window right away, with Undo. Your plan never leaves your computer: Claude talks to the app over a private local connection.",
  author: { name: "Drake Chen" },
  repository: { type: "git", url: "https://github.com/drakejhc/A-Window" },
  icon: "icon.png",
  server: { type: "node", entry_point: "server/mcp.cjs", mcp_config: { command: "node", args: ["${__dirname}/server/mcp.cjs"] } },
  tools: TOOLS.map((t) => ({ name: t.name, description: t.description.split(". ")[0].replace(/\.$/, "") + "." })),
  compatibility: { platforms: ["darwin", "win32"] },
  license: "UNLICENSED",
};
writeFileSync(path.join(stage, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

const mcpb = path.join("node_modules", ".bin", process.platform === "win32" ? "mcpb.cmd" : "mcpb");
const run = (args) => execFileSync(mcpb, args, { stdio: "inherit", shell: process.platform === "win32" });
run(["validate", path.join(stage, "manifest.json")]);
run(["pack", stage, out]);
console.log(`Wrote ${out}`);
