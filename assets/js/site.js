/* PumpkinLoaderDev - shared page frame, navigation, search, code highlighting and API cards.
   Plain JavaScript, no build step: the site works from a web server and straight from the folder (file://). */
(function () {
  "use strict";
  const ROOT = document.body.dataset.root || "";
  const HERE = document.body.dataset.page || "index.html";

  // ------------------------------------------------------------------ site map (sidebar + search)
  const NAV = [
    { title: "Start here", items: [
      { t: "Home", u: "index.html", d: "What PumpkinLoader is and what you can make" },
      { t: "Getting started", u: "docs/getting-started.html", d: "Install the loader and make your first mod in 5 minutes" },
      { t: "mod.json", u: "docs/mod-json.html", d: "The file every mod needs: name, version, what to load" },
    ] },
    { title: "Kinds of mods", items: [
      { t: "Content mods", u: "docs/content-mods.html", d: "No code: replace textures, footstep sounds (content.json)" },
      { t: "Game data tables", u: "docs/game-data.html", d: "Change crops, items and prices with the game's own JSON tables" },
      { t: "Lua mods", u: "docs/lua-mods.html", d: "Scripts: hooks, chat and console commands, timers" },
      { t: "C++ mods", u: "docs/cpp-mods.html", d: "DLL mods with the PumpkinLoader API and PLHelpers" },
    ] },
    { title: "Tools & sharing", items: [
      { t: "Console, log & dump", u: "docs/tools.html", d: "Commands in the loader console or the game chat (/help), the log, PumpkinDebug.log, dump" },
      { t: "Settings files", u: "docs/settings.html", d: "config.ini / settings.json get a settings form in the loader" },
      { t: "Publishing", u: "docs/publishing.html", d: "GitHub topic, release zip and automatic releases" },
      { t: "Examples", u: "docs/examples.html", d: "Four complete example mods to copy" },
    ] },
    { title: "API reference", items: [
      { t: "Overview", u: "api/index.html", d: "Which API to use, threads, versions" },
      { t: "MCP server", u: "api/mcp.html", d: "Download pumpkinloader-mcp.mjs: this reference, the dump and your logs in your AI assistant" },
      { t: "C API (PL_API)", u: "api/c-api.html", d: "The stable C functions every DLL mod gets" },
      { t: "PLHelpers (C++)", u: "api/helpers.html", d: "Header-only helpers: fields, calls, player, keys, ini" },
      { t: "Lua API", u: "api/lua.html", d: "Globals, UObject and Params for Lua mods" },
    ] },
  ];
  const ALL = NAV.flatMap(s => s.items);
  const href = u => ROOT + u;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ------------------------------------------------------------------ API cards
  const API = window.PL_API || [];
  const SETS = { c: { page: "api/c-api.html", pill: "c", label: "C" }, helpers: { page: "api/helpers.html", pill: "cpp", label: "C++" }, lua: { page: "api/lua.html", pill: "luai", label: "Lua" } };
  const apiId = e => (e.id || e.name).replace(/[^A-Za-z0-9_]+/g, "-");
  document.querySelectorAll("[data-api]").forEach(box => {
    const set = box.dataset.api, items = API.filter(e => e.set === set), groups = [];
    items.forEach(e => { let g = groups.find(g => g.name === e.group); if (!g) groups.push(g = { name: e.group, items: [] }); g.items.push(e); });
    box.innerHTML = `<div class="api-filter"><input type="search" placeholder="Filter ${items.length} entries by name or text"></div>` +
      groups.map(g => `<section class="api-group"><h2 id="g-${g.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}">${esc(g.name)}</h2>` + g.items.map(e => `
      <article class="api" id="${apiId(e)}" data-text="${esc((e.name + " " + e.desc + " " + (e.sig || "")).toLowerCase())}">
        <header><h3><a href="#${apiId(e)}">${esc(e.name)}</a></h3><span class="pill ${SETS[set].pill}">${SETS[set].label}</span>${e.since ? `<span class="pill since">since ${esc(e.since)}</span>` : ""}</header>
        ${e.sig ? `<div class="sig"><pre data-lang="${e.lang || (set === "lua" ? "lua" : "cpp")}">${esc(e.sig)}</pre></div>` : ""}
        <div class="desc">${e.desc}</div>
        ${(e.params && e.params.length) || e.returns ? `<div class="meta">
          ${e.params && e.params.length ? `<b>Parameters</b><dl>${e.params.map(p => `<dt>${esc(p[0])}</dt><dd>${p[1]}</dd>`).join("")}</dl>` : ""}
          ${e.returns ? `<b>Returns</b><div>${e.returns}</div>` : ""}</div>` : ""}
        ${e.example ? `<details ${e.open ? "open" : ""}><summary>Example</summary><pre data-lang="${e.exLang || e.lang || (set === "lua" ? "lua" : "cpp")}">${esc(e.example)}</pre></details>` : ""}
        ${e.see ? `<div class="see">See also: ${e.see.map(s => { const t = API.find(x => x.name === s); return t ? `<a href="${href(SETS[t.set].page)}#${apiId(t)}">${esc(s)}</a>` : esc(s); }).join(" ")}</div>` : ""}
      </article>`).join("") + "</section>").join("");
    const f = box.querySelector(".api-filter input");
    f.oninput = () => {
      const q = f.value.trim().toLowerCase();
      box.querySelectorAll(".api").forEach(a => a.classList.toggle("hidden", q && !a.dataset.text.includes(q) ));
      box.querySelectorAll(".api-group").forEach(s => s.style.display = s.querySelector(".api:not(.hidden)") ? "" : "none");
    };
  });

  // ------------------------------------------------------------------ frame: top bar, sidebar, toc, footer
  const main = document.querySelector("main.page");
  const home = document.body.classList.contains("home");
  const top = document.createElement("header");
  top.className = "topbar";
  top.innerHTML = `
    <a class="brand" href="${href("index.html")}"><img src="${href("assets/img/icon.png")}" alt=""><span>PumpkinLoader<b>Dev</b></span></a>
    <nav class="topnav">
      <a href="${href("docs/getting-started.html")}" ${HERE.startsWith("docs/") ? 'class="on"' : ""}>Guides</a>
      <a href="${href("api/index.html")}" ${HERE.startsWith("api/") ? 'class="on"' : ""}>API</a>
      <a href="${href("docs/examples.html")}">Examples</a>
      <a href="${href("about.html")}" ${HERE === "about.html" ? 'class="on"' : ""}>About me</a>
    </nav>
    <div class="search"><input type="search" placeholder="Search the docs and API" aria-label="Search" autocomplete="off"><kbd>/</kbd><div class="results"></div></div>
    <button class="menu-btn" aria-label="Menu">☰</button>`;
  document.body.prepend(top);

  const sidebar = document.createElement("aside");
  sidebar.className = "sidebar";
  sidebar.innerHTML = `<nav class="side-panel"><div class="menu-top">${top.querySelector(".topnav").innerHTML}</div>${NAV.map(s => `<h4>${s.title}</h4>` + s.items.map(i =>
    `<a href="${href(i.u)}" class="${i.u === HERE ? "on" : ""}"><span class="dot"></span>${i.t}</a>`).join("")).join("")}</nav>`;

  if (!home && main) {
    const layout = document.createElement("div");
    layout.className = "layout";
    main.before(layout);
    layout.append(sidebar, main);
    const heads = [...main.querySelectorAll("h2, h3.toc")];
    if (heads.length > 1 && !document.body.dataset.notoc) {
      const toc = document.createElement("aside");
      toc.className = "toc";
      toc.innerHTML = `<div class="side-panel"><h4>On this page</h4>${heads.map(h => {
        if (!h.id) h.id = h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        return `<a href="#${h.id}" class="${h.tagName === "H3" ? "lvl3" : ""}">${esc(h.textContent)}</a>`;
      }).join("")}</div>`;
      layout.append(toc);
    } else layout.classList.add("wide");
    // previous / next
    const i = ALL.findIndex(x => x.u === HERE);
    if (i >= 0) {
      const prev = ALL[i - 1], next = ALL[i + 1];
      const pn = document.createElement("div");
      pn.className = "grid";
      pn.style.marginTop = "40px";
      pn.innerHTML = (prev ? `<a class="card" href="${href(prev.u)}"><p>← Previous</p><h3>${prev.t}</h3></a>` : "<span></span>") +
                     (next ? `<a class="card" href="${href(next.u)}" style="text-align:right"><p>Next →</p><h3>${next.t}</h3></a>` : "");
      main.append(pn);
    }
  }
  if (home || !main) document.body.append(sidebar);  // phone menu only (hidden on big screens)
  const foot = document.createElement("footer");
  foot.className = "site";
  foot.innerHTML = `PumpkinLoaderDev · docs for <a href="https://github.com/surgamingoninsulin/PumpkinLoader">PumpkinLoader</a> by SurGamingOnInsulin ·
    licensed under the <a href="https://www.gnu.org/licenses/gpl-3.0.html" target="_blank" rel="noopener">GNU GPL v3</a>`;
  // Download buttons: <a data-release="owner/repo" data-asset="exe|zip"> goes straight to the newest release's file;
  // the element [data-release-note] next to it says which version. No release yet: says so and opens the releases page.
  document.querySelectorAll("a[data-release]").forEach(btn => {
    const repo = btn.dataset.release, ext = (btn.dataset.asset || "zip").toLowerCase();
    const note = btn.parentElement.querySelector("[data-release-note]");
    const file = btn.dataset.file || repo.split("/")[1] + "." + ext;
    fetch(`https://api.github.com/repos/${repo}/releases/latest`)
      .then(r => r.status === 404 ? null : r.ok ? r.json() : Promise.reject())
      .then(rel => {
        if (!rel) { if (note) note.textContent = "No release yet - it is coming soon. The button opens the releases page."; return; }
        const asset = (rel.assets || []).find(a => a.name.toLowerCase().endsWith("." + ext));
        if (!asset) return;
        btn.href = asset.browser_download_url;
        if (note) note.textContent = `Downloads ${file} (${rel.tag_name}, ${asset.size >= 1048576 ? (asset.size / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(asset.size / 1024)) + " KB"}) from GitHub`;
      }).catch(() => {});
  });
  document.body.append(foot);
  const menuBtn = top.querySelector(".menu-btn");
  menuBtn.onclick = e => { e.stopPropagation(); document.body.classList.toggle("nav-open"); };
  document.addEventListener("click", e => {  // tap outside the menu or on a link: close it
    if (document.body.classList.contains("nav-open") && (!sidebar.contains(e.target) || e.target.closest("a")))
      document.body.classList.remove("nav-open");
  });

  // ------------------------------------------------------------------ syntax highlighting
  const KW = {
    cpp: "alignas auto bool break case catch char class const constexpr continue default delete do double else enum explicit extern false final float for friend if inline int int32_t long namespace new noexcept nullptr operator override private protected public return short signed sizeof static static_cast reinterpret_cast struct switch template this throw true try typedef typename uint8_t uint32_t union unsigned using virtual void volatile while #include #define #ifndef #ifdef #endif #pragma __declspec dllexport",
    lua: "and break do else elseif end false for function goto if in local nil not or repeat return then true until while",
    json: "true false null", ini: "", cmake: "", bat: "",
  };
  const RULES = {
    cpp: [["t-c", /\/\/[^\n]*|\/\*[\s\S]*?\*\//y], ["t-s", /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/y], ["t-p", /#\s*[a-z]+/y], ["t-n", /\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?f?\b/y], ["w", /[A-Za-z_][A-Za-z0-9_]*/y]],
    lua: [["t-c", /--\[\[[\s\S]*?\]\]|--[^\n]*/y], ["t-s", /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\[\[[\s\S]*?\]\]/y], ["t-n", /\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b/y], ["w", /[A-Za-z_][A-Za-z0-9_]*/y]],
    json: [["t-c", /\/\/[^\n]*|\/\*[\s\S]*?\*\//y], ["key", /"(?:\\.|[^"\\\n])*"(?=\s*:)/y], ["t-s", /"(?:\\.|[^"\\\n])*"/y], ["t-n", /-?\b\d+(?:\.\d+)?\b/y], ["w", /[A-Za-z_]+/y]],
    ini: [["t-c", /[;#][^\n]*/y], ["t-sec", /^\[[^\]\n]+\]/my], ["key", /^[ \t]*[A-Za-z0-9_.]+(?=\s*=)/my], ["t-n", /\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b/y]],
    cmake: [["t-c", /#[^\n]*/y], ["t-s", /"(?:\\.|[^"\\\n])*"/y], ["t-f", /[A-Za-z_]+(?=\()/y], ["t-t", /\$\{[^}]*\}/y]],
    bat: [["t-c", /(?:^|\s)(?:REM|::)[^\n]*/my], ["t-s", /"[^"\n]*"/y], ["t-k", /\b(?:cmake|git|cd|set|echo)\b/y]],
  };
  function highlight(code, lang) {
    const rules = RULES[lang]; if (!rules) return esc(code);
    const kw = new Set((KW[lang] || "").split(" "));
    let out = "", i = 0, plain = "";
    const flush = () => { if (plain) { out += esc(plain); plain = ""; } };
    while (i < code.length) {
      let hit = null;
      for (const [cls, re] of rules) { re.lastIndex = i; const m = re.exec(code); if (m && m.index === i && m[0].length) { hit = [cls, m[0]]; break; } }
      if (!hit) { plain += code[i++]; continue; }
      let [cls, txt] = hit;
      if (cls === "w") {
        const after = code.slice(i + txt.length).match(/^\s*\(/);
        cls = kw.has(txt) ? "t-k" : after ? "t-f" : /^(PL_[A-Za-z]+|pl|std|[A-Z][A-Za-z0-9]*[a-z][A-Za-z0-9]*_?[A-Z]?[A-Za-z]*|UObject|Params)$/.test(txt) && lang !== "json" ? "t-t" : "";
      }
      if (cls === "key") cls = "t-key";
      flush(); out += cls ? `<span class="${cls}">${esc(txt)}</span>` : esc(txt); i += txt.length;
    }
    flush(); return out;
  }
  const LANG = { cpp: "C++", lua: "Lua", json: "JSON", ini: "INI", cmake: "CMake", bat: "Shell", text: "Text" };
  document.querySelectorAll("pre[data-lang]").forEach(pre => {
    const lang = pre.dataset.lang, raw = pre.textContent.replace(/^\n/, "").replace(/\s+$/, "");
    pre.innerHTML = `<code>${highlight(raw, lang)}</code>`;
    if (pre.closest(".sig")) return;
    const wrap = document.createElement("div");
    wrap.className = "code";
    wrap.innerHTML = `<div class="bar"><span class="lang">${LANG[lang] || lang}</span>${pre.dataset.file ? `<span class="file">${esc(pre.dataset.file)}</span>` : ""}<button class="copy">Copy</button></div>`;
    pre.before(wrap); wrap.append(pre);
    const b = wrap.querySelector(".copy");
    b.onclick = () => {
      const done = () => { b.textContent = "Copied!"; b.classList.add("done"); setTimeout(() => { b.textContent = "Copy"; b.classList.remove("done"); }, 1400); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(raw).then(done);
      else { const t = document.createElement("textarea"); t.value = raw; document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); done(); }
    };
  });

  // ------------------------------------------------------------------ search (pages, page headings in the map, every API entry)
  const INDEX = ALL.map(p => ({ t: p.t, d: p.d, u: p.u, k: "Page" }))
    .concat(API.map(e => ({ t: e.name, d: (e.desc || "").replace(/<[^>]+>/g, "").slice(0, 90), u: SETS[e.set].page + "#" + apiId(e), k: SETS[e.set].label + " API" })))
    .concat((window.PL_TOPICS || []).map(x => ({ t: x[0], d: x[2] || "", u: x[1], k: "Topic" })));
  const input = top.querySelector(".search input"), res = top.querySelector(".results");
  let sel = 0, hits = [];
  function search() {
    const q = input.value.trim().toLowerCase();
    if (!q) { res.classList.remove("open"); return; }
    const words = q.split(/\s+/);
    hits = INDEX.map(x => {
      const t = x.t.toLowerCase(), all = (x.t + " " + x.d).toLowerCase();
      if (!words.every(w => all.includes(w))) return null;
      return [x, (t === q ? 100 : t.startsWith(q) ? 50 : t.includes(q) ? 20 : 0) + (x.k === "Page" ? 5 : 0)];
    }).filter(Boolean).sort((a, b) => b[1] - a[1]).slice(0, 12).map(h => h[0]);
    sel = 0;
    res.innerHTML = hits.length ? hits.map((h, i) => `<a href="${href(h.u)}" class="${i === 0 ? "sel" : ""}"><b>${esc(h.t)}</b> <span class="pill since">${h.k}</span><small>${esc(h.d)}</small></a>`).join("")
                                : `<div class="none">Nothing found for “${esc(q)}”.</div>`;
    res.classList.add("open");
  }
  input.addEventListener("input", search);
  input.addEventListener("keydown", e => {
    const links = [...res.querySelectorAll("a")];
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length; links.forEach((a, i) => a.classList.toggle("sel", i === sel)); }
    if (e.key === "Enter" && links[sel]) location.href = links[sel].href;
    if (e.key === "Escape") { input.value = ""; res.classList.remove("open"); input.blur(); }
  });
  document.addEventListener("click", e => { if (!top.querySelector(".search").contains(e.target)) res.classList.remove("open"); });
  document.addEventListener("keydown", e => { if (e.key === "/" && document.activeElement.tagName !== "INPUT") { e.preventDefault(); input.focus(); } });

  // jump to an API anchor after the cards were built
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(() => t.scrollIntoView(), 30); }
})();
