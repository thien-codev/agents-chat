// What the browser tests share: a server, a browser, and stand-ins for the database and the connector
import {after, before} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {serve} from "../scripts/dev.mjs";

const {chromium} = createRequire(import.meta.url)("playwright");
let server, browser, url;
before(async () => {
  server = await serve(0);
  url = `http://localhost:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  server?.close();
});

export async function open(width = 1280, prepare) {
  const page = await (await browser.newContext({viewport: {width, height: 800}})).newPage();
  await prepare?.(page);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("https://fonts.googleapis.com/**", r => r.abort());
  await page.goto(url);
  await page.locator("#setup").waitFor();
  return {page, errors};
}
export const noSidewaysScroll = async page =>
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "the page scrolls sideways");

export const TEAM = `---
team: "Exam team"
role: "Student"
context: "I study for an exam.\\nOne hour a day."
rules: "Be short."
---

---
name: planner
model: claude-haiku-5-5
---
Plans the week.

---
name: checker
---
Checks the plan.
`;
export async function openTeamFile(page) {
  await page.setInputFiles("#file", {name: "team.md", mimeType: "text/markdown", buffer: Buffer.from(TEAM)});
  await page.locator("#ags .ag").nth(1).waitFor();
}

// A small database, a recorder of prompts and a recorder of connector calls, put over the stand-in.
// A test can set these in the page's sessionStorage, so that they survive a reload:
// docs (the database), hold ("line" or "full": those replies never come), fail ("line" or "full": those replies fail), nowake (waking a session fails)
export const withDatabase = page => page.addInitScript(() => {
  const docs = window.docs = JSON.parse(sessionStorage.docs || "{}"), watchers = new Set();
  window.prompts = []; window.calls = [];
  const kids = p => Object.keys(docs).filter(k => k.startsWith(p + "/") && !k.slice(p.length + 1).includes("/"))
    .map(k => ({id: k.slice(p.length + 1), data: () => docs[k]}));
  const changed = () => { sessionStorage.docs = JSON.stringify(docs); watchers.forEach(f => f()); };
  window.write = (p, d) => { docs[p] = d; changed(); };
  const list = p => ({orderBy: () => list(p), limit: () => list(p), get: async () => ({docs: kids(p)}),
    onSnapshot: next => { const f = () => next({docs: kids(p), metadata: {fromCache: false}}); watchers.add(f); queueMicrotask(f); return () => watchers.delete(f); }});
  const db = {collection: list, doc: p => ({set: async d => window.write(p, d), delete: async () => { delete docs[p]; changed(); }})};
  const user = {id: async () => "u_1", can: async () => true};
  const mcp = {callTool: async (...a) => { if (sessionStorage.nowake) throw {code: "not_found"}; window.calls.push(a); }};
  let real;
  Object.defineProperty(window, "claude", {get: () => real, set: c => {
    real = {use: async n => {
      if (n !== "sample") return {db, user, mcp}[n] ?? null;
      const s = await c.use(n), rec = (p, o) => {
        window.prompts.push(p);
        const kind = p.startsWith("This is a busy") ? "line" : "full";
        if (sessionStorage.hold === kind) return new Promise(() => {});
        if (sessionStorage.fail === kind) return Promise.reject({code: "rate_limited"});
        const own = window.reply?.(p);
        if (own !== undefined) { o?.onText?.({text: own}); return Promise.resolve({text: own, modelApplied: "claude-sonnet-5-6"}); }
        return s(p, o);
      };
      return Object.assign(rec, {json: s.json});
    }};
  }});
});
