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

try {
  await Promise.all([
    (async () => { const p = await open(1280, 800, "light"); await createTeam(p); await shot(p, "members"); await chat(p); await shot(p, "chat"); })(),
    (async () => { const p = await open(390, 844, "light"); await shot(p, "phone-setup"); await p.click("#words [data-guide]"); await shot(p, "phone-guide"); })(),
    (async () => { const p = await open(390, 844, "dark"); await createTeam(p); await chat(p); await shot(p, "phone-chat-dark"); })(),
  ]);
} finally {
  await browser.close();
  server.close();
}
