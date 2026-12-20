#!/usr/bin/env node
// Render a raw terminal capture (from `script`) to a PNG with xterm.js in
// headless Chrome. Needs `playwright-core` and `@xterm/xterm` resolvable from
// the current directory (install them in a scratch dir, not in this repo).
//
//   node render.mjs <capture.raw> <out.png> [cols] [rows] [title]
//
// CHROME_PATH overrides the Chrome binary (default: macOS Google Chrome).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(path.join(process.cwd(), "noop.js"));
const { chromium } = require("playwright-core");
const xtermDir = path.dirname(require.resolve("@xterm/xterm/package.json"));

const [input, output, cols = "110", rows = "44", title = "9rh"] = process.argv.slice(2);
if (!input || !output) {
  console.error("usage: node render.mjs <capture.raw> <out.png> [cols] [rows] [title]");
  process.exit(2);
}
// `script` on macOS prefixes the capture with ^D and backspaces; drop them.
const raw = fs.readFileSync(input, "latin1").replace(/^\x04\x08\x08/, "");
const data = Buffer.from(raw, "latin1").toString("base64");

const html = `<!doctype html><html><head><meta charset="utf-8">
<style>${fs.readFileSync(path.join(xtermDir, "css/xterm.css"), "utf8")}
body{margin:0;background:#0b0e14;padding:28px;display:inline-block}
.win{border-radius:10px;overflow:hidden;box-shadow:0 18px 48px rgba(0,0,0,.55);background:#11151c;border:1px solid #232a35}
.bar{height:30px;display:flex;align-items:center;gap:8px;padding:0 12px;background:#1a1f29;color:#8b95a7;font:12px -apple-system,Helvetica,sans-serif}
.dot{width:12px;height:12px;border-radius:50%}.t{flex:1;text-align:center;margin-right:52px}
#term{padding:10px 12px}
.xterm-viewport{overflow:hidden!important}
</style><script>${fs.readFileSync(path.join(xtermDir, "lib/xterm.js"), "utf8")}</script></head>
<body><div class="win"><div class="bar"><span class="dot" style="background:#ff5f57"></span><span class="dot" style="background:#febc2e"></span><span class="dot" style="background:#28c840"></span><span class="t">${title}</span></div><div id="term"></div></div>
<script>
const term = new Terminal({cols:${Number(cols)},rows:${Number(rows)},fontFamily:'Menlo, Monaco, monospace',fontSize:13,lineHeight:1.15,
  theme:{background:'#11151c',foreground:'#d7dce4',black:'#1b1f27',brightBlack:'#5c6773',blue:'#5aa9ff',brightBlue:'#82bfff',cyan:'#4fd1c5',brightCyan:'#7ee8de',
  green:'#7fd962',brightGreen:'#a3ec8b',magenta:'#c792ea',brightMagenta:'#e0b3ff',red:'#ff6b6b',brightRed:'#ff8f8f',yellow:'#ffd866',brightYellow:'#ffe699',white:'#d7dce4',brightWhite:'#ffffff'},
  allowProposedApi:true});
term.open(document.getElementById('term'));
const bytes = Uint8Array.from(atob('${data}'), c => c.charCodeAt(0));
term.write(bytes, () => { window.__done = true; });
</script></body></html>`;

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const page = await browser.newPage({ deviceScaleFactor: 2 });
await page.setContent(html);
await page.waitForFunction(() => window.__done === true);
await page.waitForTimeout(300);
await (await page.$("body")).screenshot({ path: output });
await browser.close();
console.error(`wrote ${output}`);
