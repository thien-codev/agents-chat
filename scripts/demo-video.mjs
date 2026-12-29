// Records the README's conversation video from the running page. Writes docs/images/conversation.gif and .mp4. Needs ffmpeg.
// The page is real. The conversation is an example written here, not real Claude replies: the team's name says "Example".
import {createRequire} from "node:module";
import {serve} from "./dev.mjs";
import {record} from "./record.mjs";

const TEAM = `---
team: "Example: candle shop"
role: "CEO"
context: "An online shop for handmade candles, run by two people. We want more repeat orders."
rules: ""
---

${[["shop-lead", "Leads the team and splits the work."], ["marketer", "Plans posts and offers."], ["content-writer", "Writes emails and product pages."],
  ["customer-support", "Answers customers and collects their questions."], ["quality-checker", "Checks the work before it goes out."]]
  .map(([name, does]) => `---\nname: ${name}\n---\n${does}\n`).join("\n")}`;

// One entry for each message from the user: the short lines, then the full answers of the members marked "deep"
const ROUNDS = [
  {
    ask: "Hi team! How do we get more repeat orders by summer?",
    lines: [
      {handle: "shop-lead", say: "Good goal. Let me turn it into a short plan.", deep: true, point: "a plan"},
      {handle: "marketer", say: "People who already bought are the easiest to win back. I'd start there, not with ads."},
      {handle: "customer-support", say: "Many buyers don't know how long a candle lasts. A reminder at the right time would help them.", to: "marketer"},
      {handle: "quality-checker", say: "Then we need one number to watch: how many buyers order a second time."},
    ],
    answers: {
      "shop-lead": {say: "Here is the plan:\n1. Email every buyer some weeks after their order.\n2. Add a burn time to each product page.\n3. Count second orders each month.\n\ncontent-writer, can you draft the email?", next: "content-writer"},
      "content-writer": {say: "Yes. I'll keep it short and friendly, with one button to order again. I also wrote a task for the product pages.", next: "human",
        task: {title: "Add burn time to every product page", brief: "Goal: buyers know how long each candle lasts. Add one line with the burn time to every product page. Done when every page shows it."}},
    },
  },
  {
    ask: "@content-writer show me the email",
    lines: [{handle: "content-writer", say: "", deep: true, point: "the email"}],
    answers: {"content-writer": {say: "Subject: Is your candle almost gone?\n\nHi there,\nWe hope your candle made some evenings warmer. If it is close to the end, your favourite scent is one click away.\n\nOrder again\n\nWarm wishes from both of us", next: "human"}},
  },
];

function standIn(rounds) {
  const pause = ms => new Promise(r => setTimeout(r, ms));
  let round = -1;
  const sample = async (prompt, {onText} = {}) => {
    let text;
    if (prompt.startsWith("This is a busy, friendly group chat")) {
      round++;
      await pause(700);
      text = rounds[round].lines.map(l => JSON.stringify({to: null, deep: false, point: "", ...l})).join("\n") + "\n";
    } else {
      await pause(2200);
      text = JSON.stringify({task: null, ...rounds[round].answers[prompt.match(/^You are "([^"]+)"/)[1]]});
    }
    onText?.({text});
    return {text};
  };
  window.claude = {use: async name => (name === "sample" ? sample : null)};
}

const {chromium} = createRequire(import.meta.url)("playwright");
const server = await serve(0), browser = await chromium.launch();
try {
  const page = await (await browser.newContext({viewport: {width: 960, height: 640}, deviceScaleFactor: 2, colorScheme: "light"})).newPage();
  await page.route("**/claude-stand-in.js", r => r.fulfill({contentType: "text/javascript", body: `(${standIn})(${JSON.stringify(ROUNDS)})`}));
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.locator("#setup").waitFor();
  await page.setInputFiles("#file", {name: "team.md", mimeType: "text/markdown", buffer: Buffer.from(TEAM)});
  await page.locator("#ags .ag").nth(4).waitFor();
  await page.fill("#uname", "Sam");
  await page.click("#open");
  await page.locator("#hello").waitFor();
  await page.evaluate(() => document.fonts.ready);

  await record(page, "conversation", {}, async () => {
    await page.waitForTimeout(1000);
    for (const {ask, answers} of ROUNDS) {
      await page.click("#t");
      await page.locator("#t").pressSequentially(ask, {delay: 35});
      await page.waitForTimeout(300);
      await page.press("#t", "Enter");
      const last = Object.values(answers).at(-1).say.split("\n")[0];
      await page.locator("#list .msg", {hasText: last}).waitFor({timeout: 40000});
      await page.waitForTimeout(3000);
    }
  });
} finally {
  await browser.close();
  server.close();
}
