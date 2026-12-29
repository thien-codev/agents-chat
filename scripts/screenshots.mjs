// Takes the README's pictures from the running page, with the stand-in replies. Writes docs/images/.
import {mkdir} from "node:fs/promises";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {serve} from "./dev.mjs";

const {chromium} = createRequire(import.meta.url)("playwright");
const dir = new URL("../docs/images/", import.meta.url);
await mkdir(dir, {recursive: true});
const server = await serve(0), browser = await chromium.launch();
const url = `http://localhost:${server.address().port}/`;

async function open(width, height, colorScheme) {
  const page = await (await browser.newContext({viewport: {width, height}, colorScheme, deviceScaleFactor: 2})).newPage();
  await page.goto(url);
  await page.locator("#setup").waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const shot = (page, name) => page.screenshot({path: fileURLToPath(new URL(name + ".png", dir))});
async function createTeam(page) {
  await page.click("#ex button >> nth=0");
  await page.fill("#uname", "Sam");
  await page.click("#gen");
  await page.locator("#ags .ag").nth(4).waitFor();
}
async function chat(page) {
  await page.click("#open");
  await page.fill("#t", "Hello team, what should we work on first?");
  await page.click("#f button");
  await page.getByText("Stand-in full answer from product-owner.").waitFor({timeout: 30000});
  await page.waitForTimeout(600);
}

// An example answer from Claude, imported as a user would, and an example of formatted messages
const ANSWER = `---
name: animator
description: Makes the videos
---
You turn a script into a short vertical video with sound.

---
name: critic
description: Compares the versions
---
You compare the versions for hook, pacing and how easy they are to read.
=== work so far ===
Goal: short videos for people who learn to code.
Done: animator made version A (cozy) and version B (comic).
Done: critic compared them. B is easier to read on a phone.
Decided: keep the comic style.
Next: pick the idea for video 2.
=== end of agents ===`;
const TALK = [
  ["Sam", "Report what you have done", {human: true, role: "CEO"}],
  ["critic", "Two versions are finished, and **version B is the stronger one**.\n\n| Version | Style | Easy to read on a phone |\n| --- | --- | --- |\n| A | Cozy | Good |\n| B | Comic | **Very good** |\n\nNext steps:\n1. You pick the idea for video 2\n2. The animator makes two versions again", {to: "Sam"}],
  ["animator", "Version B took one round of changes:\n- the first picture now shows the result\n- the last picture stays **3 seconds**, not 1", {to: "critic"}],
];
async function importTeam(page) {
  await page.click("#getb");
  await page.setViewportSize({width: 1280, height: 960});
  await page.locator("#dget").screenshot({path: fileURLToPath(new URL("get-agents.png", dir))});
  await page.setViewportSize({width: 1280, height: 800});
  await page.fill("#gpaste", ANSWER);
  await page.click("#gread");
  await page.locator("#ags .ag").nth(1).waitFor();
  await page.fill("#uname", "Sam");
  await page.fill("#tname", "Video team");
  await page.locator("#past").evaluate(e => e.scrollIntoView({block: "center"}));
  await page.waitForTimeout(400);
  await shot(page, "earlier-work");
  await page.click("#open");
  await page.locator("#t").waitFor();
  await page.evaluate(talk => {
    const all = JSON.parse(localStorage.atc), team = Object.keys(all).find(k => !k.slice(6).includes("/"));
    talk.forEach(([from, text, more], i) => { all[`${team}/messages/2026122910000${i}`] = {from, text, ts: `2026-12-29T10:0${i}:00.000Z`, ...more}; });
    localStorage.atc = JSON.stringify(all);
  }, TALK);
  await page.reload();
  await page.locator("#list .msg").nth(2).waitFor();
  await page.waitForTimeout(600);
  await shot(page, "formatted-answers");
}

try {
  await Promise.all([
    (async () => { const p = await open(1280, 800, "light"); await importTeam(p); })(),
    (async () => { const p = await open(1280, 800, "light"); await createTeam(p); await shot(p, "members"); await chat(p); await shot(p, "chat"); })(),
    (async () => { const p = await open(390, 844, "light"); await shot(p, "phone-setup"); await p.click("#words [data-guide]"); await shot(p, "phone-guide"); })(),
    (async () => { const p = await open(390, 844, "dark"); await createTeam(p); await chat(p); await shot(p, "phone-chat-dark"); })(),
  ]);
} finally {
  await browser.close();
  server.close();
}
