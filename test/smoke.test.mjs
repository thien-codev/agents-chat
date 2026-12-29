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

async function open(width = 1280) {
  const page = await (await browser.newContext({viewport: {width, height: 800}})).newPage();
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
