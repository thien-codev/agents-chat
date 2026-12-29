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
