#!/usr/bin/env node
// PumpkinLoader MCP server - lets an AI assistant (Claude Code, Claude Desktop, VS Code, Cursor ...)
// read the PumpkinLoaderDev docs and API reference, and look into your Pumpkin Days install while
// you make a mod: ObjectDump.txt, PumpkinLoader.log / PumpkinDebug.log and your installed mods.
//
// One file, no packages to install: Node.js 18 or newer is all it needs.
//   Claude Code:     claude mcp add pumpkinloader -- node C:\path\to\pumpkinloader-mcp.mjs
//   Claude Desktop:  "mcpServers": { "pumpkinloader": { "command": "node", "args": ["C:\\path\\to\\pumpkinloader-mcp.mjs"] } }
//
// Where things come from:
//   docs      PUMPKINLOADER_DOCS (a folder or URL); else the website folder this file sits in, when it
//             is a copy of the site; else https://surgamingoninsulin.github.io/PumpkinLoaderDev/
//   the game  PUMPKIN_GAME_DIR (the "Pumpkin Online" folder); else found through Steam (app 618850)
//
// It only reads: it never changes files, and it only goes online for the docs pages.
// License: GNU GPL v3, like PumpkinLoader.

import { readFile, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execFile } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import vm from "node:vm";

const VERSION = "0.1.0";
const SITE = "https://surgamingoninsulin.github.io/PumpkinLoaderDev/";
const STEAM_APP = "618850";

const PAGES = [
  ["index.html", "Home"],
  ["docs/getting-started.html", "Getting started"],
  ["docs/mod-json.html", "mod.json"],
  ["docs/content-mods.html", "Content mods"],
  ["docs/game-data.html", "Game data tables"],
  ["docs/lua-mods.html", "Lua mods"],
  ["docs/cpp-mods.html", "C++ mods"],
  ["docs/tools.html", "Console, chat commands, log & dump"],
  ["docs/settings.html", "Settings files"],
  ["docs/publishing.html", "Publishing"],
  ["docs/examples.html", "Examples"],
  ["api/index.html", "API overview"],
  ["api/c-api.html", "C API (PL_API)"],
  ["api/helpers.html", "PLHelpers (C++)"],
  ["api/lua.html", "Lua API"],
  ["api/mcp.html", "MCP server"],
  ["projects/pumpkinloader.html", "PumpkinLoader"],
  ["projects/pumpkindebug.html", "PumpkinDebug"],
  ["projects/pumpkinmodexamples.html", "PumpkinModExamples"],
];

// ------------------------------------------------------------------ docs source
const here = dirname(fileURLToPath(import.meta.url));
function docsBase() {
  const env = process.env.PUMPKINLOADER_DOCS;
  if (env) return /^https?:/i.test(env) ? env.replace(/\/?$/, "/") : resolve(env);
  const site = resolve(here, "..");
  if (existsSync(join(site, "assets", "js", "api-data.js")) && existsSync(join(site, "docs"))) return site;
  return SITE;
}
const BASE = docsBase();
const cache = new Map();
async function getDoc(rel) {
  if (cache.has(rel)) return cache.get(rel);
  let text;
  if (/^https?:/.test(BASE)) {
    const r = await fetch(BASE + rel);
    if (!r.ok) throw new Error(`${rel}: HTTP ${r.status}`);
    text = await r.text();
  } else {
    text = await readFile(join(BASE, rel), "utf8");
  }
  cache.set(rel, text);
  return text;
}

// api-data.js sets window.PL_API = [...]: run it in an empty context (no require, no process).
let apiEntries = null;
async function apiData() {
  if (apiEntries) return apiEntries;
  const code = await getDoc("assets/js/api-data.js");
  const box = { window: {} };
  vm.runInNewContext(code, box, { timeout: 2000 });
  apiEntries = (box.window.PL_API || []).map(e => ({ ...e }));
  return apiEntries;
}

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " ", rarr: "→", larr: "←" };
const decode = s => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) =>
  e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e] ?? m);
const strip = html => decode(html.replace(/<[^>]+>/g, "")).replace(/[ \t]+/g, " ").trim();

// A page as Markdown-ish text: headings, lists, tables and code blocks kept.
function pageText(html) {
  let s = html.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? html;
  s = s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, "");
  const code = [];
  s = s.replace(/<pre([^>]*)>([\s\S]*?)<\/pre>/gi, (m, attrs, body) => {
    const lang = attrs.match(/data-lang="([^"]+)"/)?.[1] ?? "";
    const file = attrs.match(/data-file="([^"]+)"/)?.[1];
    code.push((file ? `${file}:\n` : "") + "```" + lang + "\n" + decode(body.replace(/<[^>]+>/g, "")).replace(/^\n/, "").trimEnd() + "\n```");
    return `\n@@CODE${code.length - 1}@@\n`;
  });
  s = s.replace(/<h([1-4])[^>]*>([\s\S]*?)<\/h\1>/gi, (m, n, t) => `\n${"#".repeat(+n)} ${strip(t)}\n`)
    .replace(/<tr[^>]*>([\s\S]*?)<\/tr>/gi, (m, row) => "| " + [...row.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(c => strip(c[1])).join(" | ") + " |\n")
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (m, t) => `- ${strip(t.replace(/<\/strong>/i, "</strong>: "))}\n`)
    .replace(/<(p|div|figure|table|ul|ol)[^>]*>/gi, "\n").replace(/<br\s*\/?>/gi, "\n");
  s = decode(s.replace(/<[^>]+>/g, "")).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n");
  return s.replace(/@@CODE(\d+)@@/g, (m, i) => code[+i]).trim();
}

function apiText(e) {
  let t = `## ${e.name}  (${{ c: "C API", helpers: "PLHelpers C++", lua: "Lua" }[e.set] ?? e.set}${e.since ? ", since " + e.since : ""})\n`;
  if (e.sig) t += "```" + (e.set === "lua" ? "lua" : "cpp") + "\n" + e.sig + "\n```\n";
  t += strip(e.desc || "") + "\n";
  if (e.params?.length) t += "Parameters:\n" + e.params.map(p => `- ${p[0]}: ${strip(p[1])}`).join("\n") + "\n";
  if (e.returns) t += "Returns: " + strip(e.returns) + "\n";
  if (e.example) t += "Example:\n```" + (e.exLang || (e.set === "lua" ? "lua" : "cpp")) + "\n" + e.example + "\n```\n";
  if (e.see?.length) t += "See also: " + e.see.join(", ") + "\n";
  return t;
}

// ------------------------------------------------------------------ the game folder
function run(cmd, args) {
  return new Promise(res => execFile(cmd, args, { windowsHide: true }, (err, out) => res(err ? "" : String(out))));
}
let gameSearch = null;  // one search, shared by calls that come in at the same time
const findGame = () => (gameSearch ??= searchGame());
async function searchGame() {
  let gameDir = null;
  const env = process.env.PUMPKIN_GAME_DIR;
  if (env && existsSync(env)) return (gameDir = resolve(env));
  const steamRoots = [];
  if (process.platform === "win32") {
    for (const key of ["HKCU\\Software\\Valve\\Steam", "HKLM\\SOFTWARE\\WOW6432Node\\Valve\\Steam"]) {
      const out = await run("reg", ["query", key]);
      const m = out.match(/(?:SteamPath|InstallPath)\s+REG_SZ\s+(.+)/i);
      if (m) steamRoots.push(m[1].trim());
    }
    steamRoots.push("C:\\Program Files (x86)\\Steam");
  } else {
    const h = process.env.HOME || "";
    steamRoots.push(join(h, ".steam", "steam"), join(h, ".local", "share", "Steam"));
  }
  for (const root of steamRoots) {
    let vdf;
    try { vdf = await readFile(join(root, "steamapps", "libraryfolders.vdf"), "utf8"); } catch { continue; }
    // each library: "path" "<dir>" ... "apps" { "618850" ... }
    for (const lib of vdf.split(/\n\s*"\d+"\s*\n/)) {
      const p = lib.match(/"path"\s+"([^"]+)"/)?.[1]?.replace(/\\\\/g, "\\");
      if (!p || !new RegExp(`"${STEAM_APP}"`).test(lib)) continue;
      const dir = join(p, "steamapps", "common", "Pumpkin Online");
      if (existsSync(dir)) return (gameDir = dir);
    }
  }
  return gameDir;
}
async function loaderDir() {
  const g = await findGame();
  if (!g) throw new Error("Pumpkin Days was not found. Set PUMPKIN_GAME_DIR to the game's \"Pumpkin Online\" folder.");
  const d = join(g, "PumpkinOnline", "Binaries", "Win64", "PumpkinLoader");
  if (!existsSync(d)) throw new Error(`PumpkinLoader is not installed in ${g} (no ${d}).`);
  return d;
}

// ------------------------------------------------------------------ tools
const TOOLS = [
  {
    name: "docs_list",
    description: "List the PumpkinLoaderDev documentation pages (guides, API reference, tools) with their paths.",
    inputSchema: { type: "object", properties: {} },
    run: async () => PAGES.map(([u, t]) => `${u}  -  ${t}`).join("\n") + `\n\n(docs from ${BASE})`,
  },
  {
    name: "docs_read",
    description: "Read one PumpkinLoaderDev page as text (code examples kept). Use a path from docs_list, e.g. docs/cpp-mods.html.",
    inputSchema: { type: "object", properties: { page: { type: "string", description: "page path, e.g. docs/mod-json.html" } }, required: ["page"] },
    run: async ({ page }) => {
      const rel = String(page).replace(/^\/+/, "").replace(/^.*PumpkinLoaderDev\//, "").split("#")[0];
      if (!/^[\w\-/]+\.html$/.test(rel) || rel.includes("..")) throw new Error("not a page path: " + page);
      return pageText(await getDoc(rel));
    },
  },
  {
    name: "docs_search",
    description: "Search the PumpkinLoaderDev guides and every API entry (C API, PLHelpers, Lua). Returns the best matching sections and API entries.",
    inputSchema: { type: "object", properties: { query: { type: "string" }, limit: { type: "number", description: "max results (default 8)" } }, required: ["query"] },
    run: async ({ query, limit = 8 }) => {
      const words = String(query).toLowerCase().split(/\W+/).filter(w => w.length > 1);
      if (!words.length) throw new Error("empty query");
      const score = t => { const l = t.toLowerCase(); return words.reduce((n, w) => n + (l.split(w).length - 1), 0) + (words.every(w => l.includes(w)) ? 5 : 0); };
      const hits = [];
      for (const e of await apiData()) {
        const t = apiText(e), s = score(t) + (words.some(w => e.name.toLowerCase().includes(w)) ? 10 : 0);
        if (s) hits.push({ s, text: t });
      }
      for (const [u, title] of PAGES) {
        let text;
        try { text = pageText(await getDoc(u)); } catch { continue; }
        for (const sec of text.split(/\n(?=## )/)) {
          const s = score(sec);
          if (s) hits.push({ s, text: `# ${title} (${u})\n${sec.length > 1800 ? sec.slice(0, 1800) + "\n…" : sec}` });
        }
      }
      hits.sort((a, b) => b.s - a.s);
      return hits.slice(0, Math.max(1, Math.min(25, limit))).map(h => h.text).join("\n\n---\n\n") || "Nothing found.";
    },
  },
  {
    name: "api_lookup",
    description: "The full API entry for a name (signature, parameters, return value, example), e.g. FindObject, pl::Call, HookFunction, AddCommand.",
    inputSchema: { type: "object", properties: { name: { type: "string" } }, required: ["name"] },
    run: async ({ name }) => {
      const n = String(name).toLowerCase().replace(/^pl::|^api->/, "");
      const all = await apiData();
      const exact = all.filter(e => e.name.toLowerCase().replace(/^pl::|^api->/, "") === n);
      const list = exact.length ? exact : all.filter(e => e.name.toLowerCase().includes(n));
      if (!list.length) return `No API entry named "${name}". Try docs_search.`;
      return list.slice(0, 6).map(apiText).join("\n---\n");
    },
  },
  {
    name: "dump_search",
    description: "Search the game's ObjectDump.txt (made by the loader's dump command) for classes, functions, properties and assets. Lines look like: index | Class | /Path.Object:Member. Run `dump` in the loader console or `/dump` in the game chat first.",
    inputSchema: {
      type: "object",
      properties: {
        pattern: { type: "string", description: "text or a regular expression, case ignored, e.g. Farming_Plot_C: or MaxWalkSpeed" },
        kind: { type: "string", description: "only this object class, e.g. Function, FloatProperty, Class, Texture2D" },
        limit: { type: "number", description: "max lines (default 60)" },
      },
      required: ["pattern"],
    },
    run: async ({ pattern, kind, limit = 60 }) => {
      const file = join(await loaderDir(), "ObjectDump.txt");
      if (!existsSync(file)) return "No ObjectDump.txt yet: start the game, load a save and type `dump` in the loader console (or `/dump` in the game chat).";
      let re;
      try { re = new RegExp(pattern, "i"); } catch { re = new RegExp(String(pattern).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"); }
      const k = kind ? String(kind).toLowerCase() : null;
      const out = [];
      let total = 0;
      for (const line of (await readFile(file, "utf8")).split(/\r?\n/)) {
        if (!re.test(line)) continue;
        if (k && (line.split("|")[1] || "").trim().toLowerCase() !== k) continue;
        if (++total <= Math.min(500, limit)) out.push(line);
      }
      const info = await stat(file);
      return `${total} matching line(s) in ObjectDump.txt (written ${info.mtime.toLocaleString()}):\n` + out.join("\n") +
        (total > out.length ? `\n… ${total - out.length} more: narrow the pattern or raise limit.` : "");
    },
  },
  {
    name: "log_read",
    description: "Read the end of PumpkinLoader.log or PumpkinDebug.log (the PumpkinDebug mod's fuller log), optionally only lines containing some text, e.g. a mod name or WARNING.",
    inputSchema: {
      type: "object",
      properties: {
        log: { type: "string", enum: ["loader", "debug", "debug-old"], description: "loader = PumpkinLoader.log (default), debug = PumpkinDebug.log, debug-old = the one from the game before" },
        filter: { type: "string", description: "only lines containing this (case ignored)" },
        lines: { type: "number", description: "how many lines from the end (default 120)" },
      },
    },
    run: async ({ log = "loader", filter, lines = 120 }) => {
      const name = { loader: "PumpkinLoader.log", debug: "PumpkinDebug.log", "debug-old": "PumpkinDebug.old.log" }[log] || "PumpkinLoader.log";
      const file = join(await loaderDir(), name);
      if (!existsSync(file)) return name === "PumpkinLoader.log" ? "No PumpkinLoader.log yet: start the game with the loader once." : `No ${name}: install the PumpkinDebug mod and start the game.`;
      let all = (await readFile(file, "utf8")).split(/\r?\n/);
      if (filter) { const f = String(filter).toLowerCase(); all = all.filter(l => l.toLowerCase().includes(f)); }
      const n = Math.max(1, Math.min(2000, lines));
      const info = await stat(file);
      return `${name} (changed ${info.mtime.toLocaleString()}), last ${Math.min(n, all.length)} of ${all.length} line(s):\n` + all.slice(-n).join("\n");
    },
  },
  {
    name: "mods_list",
    description: "The mods installed in the game's PumpkinLoader\\Mods folder: name, version, on/off, what they load (DLL, Lua, content, GameData) and the mods they need.",
    inputSchema: { type: "object", properties: {} },
    run: async () => {
      const mods = join(await loaderDir(), "Mods");
      const rows = [];
      for (const d of (await readdir(mods, { withFileTypes: true })).filter(d => d.isDirectory())) {
        const dir = join(mods, d.name);
        let j = null;
        try { j = JSON.parse((await readFile(join(dir, "mod.json"), "utf8")).replace(/^\uFEFF/, "").replace(/^\s*\/\/.*$/gm, "")); } catch { }
        if (!j) { rows.push(`${d.name}: no readable mod.json`); continue; }
        const loads = [j.Dll && (existsSync(join(dir, j.Dll)) ? `DLL ${j.Dll}` : `DLL ${j.Dll} (MISSING)`), j.Lua && `Lua ${j.Lua}`,
          existsSync(join(dir, "content.json")) && "content.json", existsSync(join(dir, "GameData")) && "GameData"].filter(Boolean);
        rows.push(`${j.Name ?? d.name} ${j.Version ?? "?"}${j.Enabled === false ? " (OFF)" : ""}  [${d.name}]  loads: ${loads.join(", ") || "nothing"}` +
          `${j.Dependencies?.length ? "  needs: " + j.Dependencies.join(", ") : ""}  loader ${j.LoaderVersion ?? "?"}+`);
      }
      return `${rows.length} mod(s) in ${mods}:\n` + rows.join("\n");
    },
  },
  {
    name: "modjson_check",
    description: "Check a mod.json text against the PumpkinLoader rules (needed fields, versions, Dll/Lua, Dependencies) and say what to fix.",
    inputSchema: { type: "object", properties: { json: { type: "string", description: "the mod.json text" } }, required: ["json"] },
    run: async ({ json }) => {
      let j;
      try { j = JSON.parse(String(json).replace(/^\uFEFF/, "").replace(/^\s*\/\/.*$/gm, "")); } catch (e) { return "Not valid JSON: " + e.message + ". PumpkinLoader would skip this mod."; }
      const problems = [], tips = [];
      const ver = v => typeof v === "string" && /^\d+(\.\d+){1,3}$/.test(v);
      if (!j.Name) problems.push("Name is missing.");
      if (!ver(j.Version)) problems.push("Version must be text like \"1.0.0\".");
      if (!ver(j.LoaderVersion)) problems.push("LoaderVersion is missing or not like \"0.7.0\": without it the mod shows red in GET MODS.");
      if (j.GameVersion && !ver(j.GameVersion)) problems.push("GameVersion should be like \"1.0.6\".");
      if (!j.GameVersion) tips.push("Add \"GameVersion\": \"1.0.6\".");
      if (!j.Author || !j.Description) tips.push("Author and Description show in MANAGE MODS and GET MODS.");
      if (j.Dll && !/\.dll$/i.test(j.Dll)) problems.push("Dll should name a .dll file.");
      if (j.Lua && !/\.lua$/i.test(j.Lua)) problems.push("Lua should name a .lua file.");
      if (!j.Dll && !j.Lua) tips.push("No Dll or Lua: fine for a content mod (content.json) or game data (GameData folder).");
      if (j.LoadOrder !== undefined && !Number.isInteger(j.LoadOrder)) problems.push("LoadOrder must be a whole number.");
      if (j.Enabled !== undefined && typeof j.Enabled !== "boolean") problems.push("Enabled must be true or false (not text).");
      if (j.Dependencies !== undefined) {
        if (!Array.isArray(j.Dependencies) || j.Dependencies.some(d => typeof d !== "string")) problems.push("Dependencies must be a list of mod names, e.g. [\"PumpkinDebug\"].");
        else tips.push("Dependencies need PumpkinLoader 0.7.8+: GET MODS installs them, and a mod added by hand without them does not load (purple card).");
      }
      return (problems.length ? "Fix:\n- " + problems.join("\n- ") : "Looks right.") + (tips.length ? "\n\nTips:\n- " + tips.join("\n- ") : "");
    },
  },
];

// ------------------------------------------------------------------ MCP over stdio (JSON-RPC, one message per line)
const send = msg => process.stdout.write(JSON.stringify(msg) + "\n");
const reply = (id, result) => send({ jsonrpc: "2.0", id, result });
const fail = (id, code, message) => send({ jsonrpc: "2.0", id, error: { code, message } });

async function handle(msg) {
  const { id, method, params = {} } = msg;
  const isCall = id !== undefined && id !== null;
  switch (method) {
    case "initialize":
      return reply(id, {
        protocolVersion: params.protocolVersion || "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "pumpkinloader", version: VERSION },
        instructions: "Tools for making Pumpkin Days mods with PumpkinLoader: docs_search / docs_read / api_lookup for the docs and API, " +
          "dump_search for game classes and functions (ObjectDump.txt), log_read for PumpkinLoader.log and PumpkinDebug.log, mods_list and modjson_check.",
      });
    case "ping":
      return isCall && reply(id, {});
    case "tools/list":
      return reply(id, { tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) });
    case "tools/call": {
      const tool = TOOLS.find(t => t.name === params.name);
      if (!tool) return fail(id, -32602, `Unknown tool: ${params.name}`);
      try {
        const text = await tool.run(params.arguments || {});
        return reply(id, { content: [{ type: "text", text: String(text) }] });
      } catch (e) {
        return reply(id, { content: [{ type: "text", text: "Error: " + (e?.message || e) }], isError: true });
      }
    }
    default:
      if (isCall) fail(id, -32601, `Method not found: ${method}`);  // notifications (no id) need no answer
  }
}

createInterface({ input: process.stdin }).on("line", line => {
  if (!line.trim()) return;
  let msg;
  try { msg = JSON.parse(line); } catch { return fail(null, -32700, "Parse error"); }
  for (const m of Array.isArray(msg) ? msg : [msg]) handle(m).catch(e => m.id != null && fail(m.id, -32603, String(e?.message || e)));
});
process.stderr.write(`pumpkinloader MCP ${VERSION} ready (docs: ${BASE})\n`);
