// Records the README's sync video: a Claude session on the left and the real page on the right. Writes docs/images/sync.gif and .mp4. Needs ffmpeg.
// Real: the page, what it saves, the call that wakes the session, and the lines quoted from the agents' prompt; these are read from the running page.
// Example text written here: what the session says and what the agents answer. The database is a small one in the browser.
import {createRequire} from "node:module";
import {serve} from "./dev.mjs";
import {record} from "./record.mjs";

const TEAM = `---
team: "Example: candle shop"
role: "CEO"
context: "We sell handmade candles online. We want a page that tells buyers how long each candle burns."
rules: ""
---

---
name: page-writer
---
Writes the texts of the product pages.

---
name: checker
---
Checks every number before it goes to buyers.
`;

// Runs in the page's frame, over window.claude
function standIn() {
  if (window === top) return;
  const docs = window.docs = {}, watchers = new Set();
  window.prompts = []; window.calls = []; window.script = [];
  const kids = p => Object.keys(docs).filter(k => k.startsWith(p + "/") && !k.slice(p.length + 1).includes("/")).map(k => ({id: k.slice(p.length + 1), data: () => docs[k]}));
  window.write = (p, d) => { docs[p] = d; watchers.forEach(f => f()); };
  const list = p => ({orderBy: () => list(p), limit: () => list(p), get: async () => ({docs: kids(p)}),
    onSnapshot: next => { const f = () => next({docs: kids(p), metadata: {fromCache: false}}); watchers.add(f); queueMicrotask(f); return () => watchers.delete(f); }});
  const db = {collection: list, doc: p => ({set: async d => window.write(p, d), delete: async () => { delete docs[p]; watchers.forEach(f => f()); }})};
  const sample = async (prompt, {onText} = {}) => {
    window.prompts.push(prompt);
    await new Promise(r => setTimeout(r, 900));
    const text = window.script.shift().map(x => JSON.stringify(x)).join("\n") + "\n";
    onText?.({text});
    return {text};
  };
  const mcp = {callTool: async (server, tool, input) => { window.calls.push({server, tool, input}); }};
  const user = {id: async () => "example", can: async () => true};
  window.claude = {use: async name => ({db, user, mcp, sample})[name] ?? null};
}

const SHELL = `<!doctype html><meta charset="utf-8"><title>Sync</title><style>
*{box-sizing:border-box;margin:0}body{height:100vh;display:grid;grid-template:52px 1fr/410px 1fr;font:15px/1.45 "Be Vietnam Pro",Inter,system-ui,sans-serif;background:#10243a;color:#eef4fa}
#cap{grid-column:1/-1;display:flex;align-items:center;padding:0 20px;font-size:18px;font-weight:600;background:#f2b632;color:#10243a}
#log{padding:14px 16px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;gap:10px}h2{font-size:15px;position:absolute;top:52px;left:0;width:410px;padding:12px 16px;background:#10243a}
.e{border-radius:10px;padding:9px 12px;background:#1d3856;white-space:pre-wrap}.e b{display:block;font-size:12.5px;color:#a8d5f8;margin-bottom:2px}.e.in{background:#17503a}.e.in b{color:#9be3bd}.e.you{background:#a8d5f8;color:#10243a;margin-left:40px}.e.you b{color:#10243a}
iframe{border:0;width:100%;height:100%;background:#fff}</style><div id="cap"></div><div id="log"></div><h2>Claude session</h2><iframe src="/"></iframe>`;

const {chromium} = createRequire(import.meta.url)("playwright");
const server = await serve(0), browser = await chromium.launch(), origin = `http://localhost:${server.address().port}`;
try {
  const page = await (await browser.newContext({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1.5, colorScheme: "light"})).newPage();
  await page.addInitScript(standIn);
  await page.route("**/claude-stand-in.js", r => r.fulfill({contentType: "text/javascript", body: ""}));
  await page.route("**/sync-video", r => r.fulfill({contentType: "text/html", body: SHELL}));
  await page.goto(`${origin}/sync-video`);
  const f = page.frames().find(x => x !== page.mainFrame());
  await f.locator("#setup").waitFor();
  await f.setInputFiles("#file", {name: "team.md", mimeType: "text/markdown", buffer: Buffer.from(TEAM)});
  await f.locator("#ags .ag").nth(1).waitFor();
  await f.fill("#uname", "Sam");
  await f.click("#open");
  await f.locator("#hello").waitFor();
  await f.evaluate(() => document.fonts.ready);
  const base = await f.evaluate(() => Object.keys(window.docs)[0]);

  const wait = ms => page.waitForTimeout(ms);
  const caption = text => page.evaluate(x => { document.querySelector("#cap").textContent = x; }, text);
  const panel = (title, text, kind = "") => page.evaluate(([t, x, k]) => {
    const e = document.createElement("div"), b = document.createElement("b");
    e.className = `e ${k}`; b.textContent = t; e.append(b, x); document.querySelector("#log").append(e);
  }, [title, text, kind]);
  const write = (path, doc) => f.evaluate(([p, d]) => window.write(p, d), [`${base}/${path}`, doc]);
  const now = () => new Date().toISOString();
  const report = (status, context) => write("links/claude-session", {title: "Burn time table", url: "", status, context, trigger: "example-task", ts: now()});
  let n = 0;
  const say = (text, more) => write(`messages/${now().replace(/\D/g, "")}s${++n}`, {from: "claude-session", text, ts: now(), kind: "session", ...more});
  const script = (...replies) => f.evaluate(r => window.script.push(...r), replies);
  const send = async text => { await f.click("#t"); await f.locator("#t").pressSequentially(text, {delay: 28}); await wait(250); await f.press("#t", "Enter"); };
  const shown = text => f.locator("#list .msg", {hasText: text}).waitFor({timeout: 30000});
  const woken = async i => { await f.waitForFunction(k => window.calls.length === k, i); return f.evaluate(k => window.calls[k - 1].input.text, i); };

  await record(page, "sync", {width: 1100}, async () => {
    await caption("1. You decide something in the session only");
    await wait(1200);
    await panel("You, in the session", "Show hours, not minutes. Leave the gift candle out.", "you");
    await wait(2200);
    const first = "Decided with Sam: hours, not minutes. The gift candle stays out.\nNext: the numbers.";
    await panel("The session saves its report", first);
    await report("working", first);
    await wait(2600);

    await caption("2. Session to chat: it asks the team");
    await panel("The session writes in the chat", "Should each candle show one number or a range?");
    await say("Should each candle show one number or a range?", {ask: true});
    await wait(2200);
    await script(
      [{handle: "page-writer", say: "A range. Buyers forgive \"40 to 45 hours\", not a wrong 45.", to: "claude-session", deep: false},
        {handle: "checker", say: "Yes, and I only approve measured hours.", to: "claude-session", deep: true, point: "a task for the hours"}],
      [{say: "I wrote a task to collect them.", next: [], task: {title: "Collect measured burn hours", brief: "Lowest and highest measured hours for each candle."}}]);
    await f.click("#answer");
    await shown("I wrote a task to collect them.");

    await caption("3. Chat to session: the answer wakes it");
    await panel("The page wakes the session with", await woken(1), "in");
    await wait(2800);
    const [id, task] = await f.evaluate(b => Object.entries(window.docs).find(([k]) => k.startsWith(b + "/tasks/")), base);
    await panel("The session reads the new task", task.title, "in");
    await wait(1800);

    await caption("4. Session to chat: it finishes the task");
    const result = "Small: 18 to 21 hours. Large: 40 to 45 hours.";
    await panel("The session saves the result", result);
    await write(id.slice(base.length + 1), {...task, status: "done", result});
    await say("The task is done. The table shows ranges now.");
    await report("working", `Decided with Sam: hours, not minutes. The gift candle stays out.\nDone: ${result}`);
    await wait(3000);

    await caption("5. Ask the team about the decision from step 1");
    await script([{handle: "checker", say: "The small and the large one. The gift candle stays out, as you decided in the session.", to: null, deep: false}]);
    const asked = await f.evaluate(() => window.prompts.length);
    await send("@checker which candles are in the table?");
    await f.waitForFunction(k => window.prompts.length > k, asked);
    const prompt = await f.evaluate(() => window.prompts.at(-1)), quote = prompt.match(/<report>\n([\s\S]*?)\n<\/report>/)[1];
    await panel("What the checker is given (copied from its prompt)", quote, "in");
    await shown("as you decided in the session");
    await wait(4000);

    await caption("6. Chat to session: you change the decision in the chat");
    await send("@claude-session put the gift candle in too");
    await panel("The page wakes the session with", (await woken(2)).split("\n\n").slice(0, 2).join("\n"), "in");
    await wait(2800);
    await panel("The session works, then reports", "The gift candle is in the table. Its hours are still open.");
    await say("The gift candle is in the table. Its hours are still open.");
    await report("waiting", "Changed by Sam in the chat: the gift candle is in.\nOpen: its hours.");
    await wait(4000);
  });
  await page.screenshot({path: "docs/images/sync.png"});
} finally {
  await browser.close();
  server.close();
}
