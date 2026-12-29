// Opens the page in a browser with stand-in replies. It does not test real Claude replies, the database or real work.
import {after, before, test} from "node:test";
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

async function open(width = 1280, prepare) {
  const page = await (await browser.newContext({viewport: {width, height: 800}})).newPage();
  await prepare?.(page);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("https://fonts.googleapis.com/**", r => r.abort());
  await page.goto(url);
  await page.locator("#setup").waitFor();
  return {page, errors};
}
const noSidewaysScroll = async page =>
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "the page scrolls sideways");

test("create a team, chat with it, and find it again after a reload", async () => {
  const {page, errors} = await open();
  assert.equal(await page.inputValue("#urole"), "CEO");
  await page.fill("#ctx", "A small coffee shop that wants more customers on weekdays.");
  await page.click("#gen");
  await page.locator("#ags .ag").nth(4).waitFor();
  await page.click("#open");
  await page.fill("#t", "hello team");
  await page.press("#t", "Enter");
  await page.getByText("Stand-in line from product-owner.").waitFor();
  await page.getByText("Stand-in full answer from product-owner.").waitFor({timeout: 30000});
  assert.equal(await page.locator("#list .msg").count(), 7); // the user, 5 short lines, 1 full answer
  await page.reload();
  await page.getByText("Stand-in full answer from product-owner.").waitFor();
  assert.deepEqual(errors, []);
});

// Lets a test answer the prompts itself: window.reply(prompt) returns a text, throws, or returns undefined for the stand-in's own reply.
const withReplies = (page, reply) => page.addInitScript(`{
  const reply = ${reply};
  let real;
  Object.defineProperty(window, "claude", {get: () => real, set: v => {
    real = {...v, use: async name => {
      const tool = await v.use(name);
      if (name !== "sample") return tool;
      return Object.assign(async (prompt, options) => {
        const text = reply(prompt);
        if (text === undefined) return tool(prompt, options);
        options?.onText?.({text});
        return {text, modelApplied: "claude-sonnet-5-6"};
      }, {json: tool.json});
    }};
  }});
}`);
async function startChat(page, message) {
  await page.fill("#ctx", "A small coffee shop that wants more customers on weekdays.");
  await page.click("#gen");
  await page.locator("#ags .ag").nth(4).waitFor();
  await page.click("#open");
  await page.fill("#t", message);
  await page.press("#t", "Enter");
}

test("every teammate who gets work in one message answers", async () => {
  const {page, errors} = await open(1280, page => withReplies(page, prompt =>
    prompt.startsWith('You are "product-owner"')
      ? JSON.stringify({say: "designer, please draw it. qa-tester, please list the checks.", next: ["designer", "qa-tester", "nobody"], task: null})
      : undefined));
  await startChat(page, "What should we do first?");
  await page.getByText("Stand-in full answer from designer.").waitFor({timeout: 30000});
  await page.getByText("Stand-in full answer from qa-tester.").waitFor({timeout: 30000});
  assert.deepEqual(errors, []);
});

test("when Claude fails, the page says so and Continue asks again", async () => {
  const {page, errors} = await open(1280, page => withReplies(page, prompt => {
    if (prompt.startsWith("You are ") && !window.failed) { window.failed = true; throw {code: "rate_limited"}; }
  }));
  await startChat(page, "What should we do first?");
  await page.locator("#more").waitFor({timeout: 30000});
  assert.notEqual(await page.textContent("#state"), "");
  await page.click("#more");
  await page.getByText("Stand-in full answer from product-owner.").waitFor({timeout: 30000});
  assert.deepEqual(errors, []);
});

test("import agents from Markdown word for word", async () => {
  const {page, errors} = await open();
  await page.setInputFiles("#file", {
    name: "agents.md", mimeType: "text/markdown",
    buffer: Buffer.from("---\nname: planner\n---\nPlans the week.\n\n- Keep this line.\n\n---\nname: checker\n---\nChecks the plan.\n"),
  });
  await page.locator("#ags .ag").nth(1).waitFor();
  assert.equal(await page.locator("#ags textarea").first().inputValue(), "Plans the week.\n\n- Keep this line.");
  assert.deepEqual(errors, []);
});

const TEAM = `---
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
async function openTeamFile(page) {
  await page.setInputFiles("#file", {name: "team.md", mimeType: "text/markdown", buffer: Buffer.from(TEAM)});
  await page.locator("#ags .ag").nth(1).waitFor();
}

test("a copied team comes back with its name, role, context, rules and members", async () => {
  const {page, errors} = await open();
  await page.evaluate(() => { navigator.clipboard.writeText = async x => { window.copied = x; }; });
  await openTeamFile(page);
  assert.equal(await page.inputValue("#tname"), "Exam team");
  assert.equal(await page.inputValue("#urole"), "Student");
  assert.equal(await page.inputValue("#ctx"), "I study for an exam.\nOne hour a day.");
  assert.equal(await page.inputValue("#rules"), "Be short.");
  await page.click("#copymd");
  assert.equal(await page.evaluate(() => window.copied), TEAM);
  assert.deepEqual(errors, []);
});

test("a pasted task result goes to the chat and the team answers", async () => {
  const {page, errors} = await open();
  await openTeamFile(page);
  await page.click("#open");
  await page.locator("#t").waitFor();
  await page.evaluate(() => {
    const m = JSON.parse(localStorage.atc), id = Object.keys(m)[0];
    m[`${id}/tasks/1`] = {title: "Book a room", brief: "Find a room.", by: "checker", status: "open", ts: new Date().toISOString()};
    localStorage.atc = JSON.stringify(m);
  });
  await page.reload();
  await page.click("#tl .task");
  assert.equal(await page.textContent("#kdone"), "Mark done");
  await page.fill("#kr", "Room 5 is booked.");
  assert.equal(await page.textContent("#kdone"), "Send result to the team");
  await page.click("#kdone");
  await page.getByText("Stand-in line from checker.").waitFor();
  assert.match(await page.locator("#list .msg.me").textContent(), /Result of "Book a room"/);
  assert.deepEqual(errors, []);
});

test("a visitor who can't save to the database keeps the team in the browser", async () => {
  const {page, errors} = await open(1280, page => page.addInitScript(() => {
    // The stand-in sets window.claude; this adds a database that refuses every save, as for people outside the owner's organization
    let real;
    const none = {docs: [], metadata: {fromCache: false}};
    const list = {orderBy: () => list, limit: () => list, onSnapshot: next => { queueMicrotask(() => next(none)); return () => {}; }};
    const db = {collection: () => list, doc: () => ({set: async () => { throw {code: "invalid_argument"}; }})};
    const user = {id: async () => "u_1", can: async () => null};
    Object.defineProperty(window, "claude", {get: () => real, set: c => { real = {use: async n => ({db, user})[n] ?? c.use(n)}; }});
  }));
  assert.match(await page.locator("#panel .where").textContent(), /private area/);
  await openTeamFile(page);
  await page.click("#open");
  await page.locator("#t").waitFor();
  assert.match(await page.locator("#keep .where").textContent(), /this browser only/);
  await page.reload();
  await page.locator("#t").waitFor();
  assert.equal(await page.textContent("#tt"), "Exam team");
  assert.deepEqual(errors, []);
});

// A small database, a recorder of prompts and a recorder of connector calls, put over the stand-in
const withDatabase = page => page.addInitScript(() => {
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
  const mcp = {callTool: async (...a) => { window.calls.push(a); }};
  let real;
  Object.defineProperty(window, "claude", {get: () => real, set: c => {
    real = {use: async n => {
      if (n !== "sample") return {db, user, mcp}[n] ?? null;
      const s = await c.use(n), rec = (p, o) => { window.prompts.push(p); return s(p, o); };
      return Object.assign(rec, {json: s.json});
    }};
  }});
});

test("a linked session and the chat know each other's context", async () => {
  const {page, errors} = await open(1280, withDatabase);
  await openTeamFile(page);
  await page.click("#open");
  await page.click(".mem.add");
  const base = await page.evaluate(() => Object.keys(window.docs)[0]);
  assert.match(await page.inputValue("#ctext"), new RegExp(`${base}/links/claude-session `));
  await page.click("#dconn .end [data-x]");

  // The session connects, reports and asks
  const now = new Date().toISOString();
  await page.evaluate(([base, now]) => {
    window.write(`${base}/links/claude-session`, {title: "Exam app", url: "https://claude.ai/code/session_x", status: "working", context: "Login page is finished.", trigger: "trig_1", ts: now});
    window.write(`${base}/messages/2`, {from: "claude-session", text: "Which topic is first?", ts: now, kind: "session", ask: true});
  }, [base, now]);
  await page.locator(".mem.ses").waitFor();
  await page.click("#answer");
  await page.getByText("Stand-in line from planner.").waitFor();
  await page.waitForFunction(() => window.calls.length === 1);
  const prompt = await page.evaluate(() => window.prompts[0]);
  assert.match(prompt, /Login page is finished\./);
  assert.match(prompt, /claude-session \[Claude session\]: Which topic is first\?/);

  // The user writes to the session only: it is woken and the team stays quiet
  const asked = await page.evaluate(() => window.prompts.length);
  await page.fill("#t", "@claude-session start with grammar");
  await page.press("#t", "Enter");
  await page.waitForFunction(() => window.calls.length === 2);
  const [server, tool, input] = await page.evaluate(() => window.calls[1]);
  assert.deepEqual([server, tool, input.trigger_id], ["Claude Code Remote", "fire_trigger", "trig_1"]);
  assert.match(input.text, /start with grammar/);
  assert.equal(await page.evaluate(() => window.prompts.length), asked);

  await page.click(".mem.ses");
  assert.match(await page.textContent("#lc"), /Login page is finished/);
  await page.click("#ldrop");
  await page.locator(".mem.ses").waitFor({state: "detached"});
  assert.deepEqual(errors, []);
});

test("without a database, a pasted report reaches the agents", async () => {
  const {page, errors} = await open();
  await openTeamFile(page);
  await page.click("#open");
  await page.click(".mem.add");
  assert.ok(await page.locator("#cauto").isHidden());
  await page.fill("#cpaste", "The CV is finished.");
  await page.click("#csave");
  await page.locator(".mem.ses").click();
  assert.match(await page.textContent("#lc"), /The CV is finished/);
  assert.deepEqual(errors, []);
});

test("a full browser says that the team is not saved", async () => {
  const {page} = await open(1280, page => page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new Error("full"); };
  }));
  assert.match(await page.locator("#panel .where").textContent(), /Not saved/);
});

test("the guide opens from the page and from a #guide link", async () => {
  const {page, errors} = await open(360);
  await page.click("#words [data-guide]");
  assert.ok(await page.locator("#dguide details").count() > 10);
  await page.click("#gh [data-x]");
  await page.evaluate(() => { location.hash = "guide"; });
  await page.locator("#dguide[open]").waitFor();
  await noSidewaysScroll(page);
  assert.deepEqual(errors, []);
});

for (const width of [360, 768, 1440]) {
  test(`setup and chat fit a ${width} px screen`, async () => {
    const {page, errors} = await open(width);
    await noSidewaysScroll(page);
    await page.fill("#ctx", "A small coffee shop that wants more customers on weekdays.");
    await page.click("#gen");
    await page.locator("#ags .ag").first().waitFor();
    await noSidewaysScroll(page);
    await page.click("#open");
    await page.locator("#t").waitFor();
    await noSidewaysScroll(page);
    assert.deepEqual(errors, []);
  });
}
