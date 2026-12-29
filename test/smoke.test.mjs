// Opens the page in a browser with stand-in replies. It does not test real Claude replies, the database or real work.
import {test} from "node:test";
import assert from "node:assert/strict";
import {TEAM, noSidewaysScroll, open, openTeamFile, withDatabase} from "./page.mjs";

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

const ANSWER = `I found 2 agents in .claude/agents.

\`\`\`\`markdown
---
name: planner
description: Plans the week
---
Plans the week word for word.

\`\`\`
npm test
\`\`\`

---
name: checker
description: Checks the plan
tools: Read, Bash
---
Checks the plan.
=== work so far ===
Done: planner made the week plan, version 2.
=== end of agents ===
\`\`\`\`

Do you want me to change anything?`;
for (const [kind, answer] of [["whole answer", ANSWER], ["code block only", ANSWER.split("````")[1].replace("markdown\n", "")], ["answer without its code block", ANSWER.replaceAll("````markdown\n", "").replaceAll("````", "")]]) {
  test(`agents come over from Claude: ${kind}`, async () => {
    const {page, errors} = await open(360);
    await page.evaluate(() => { navigator.clipboard.writeText = async x => { window.copied = x; }; });
    await page.click("#getb");
    await page.click("#gcopy");
    const asked = await page.evaluate(() => window.copied);
    for (const part of [".claude/agents", "Do not invent agents", "name: role-name", "=== end of agents ==="]) assert.ok(asked.includes(part), part);
    await noSidewaysScroll(page);
    await page.fill("#gpaste", answer);
    await page.click("#gread");
    await page.locator("#ags .ag").nth(1).waitFor();
    assert.deepEqual(await page.locator("#ags textarea").evaluateAll(a => a.map(x => x.value)),
      ["Plans the week\n\nPlans the week word for word.\n\n```\nnpm test\n```", "Checks the plan\n\nChecks the plan."]);
    assert.match(await page.textContent("#istate"), /Imported 2 agents\. The report/);
    assert.equal(await page.inputValue("#past"), "Done: planner made the week plan, version 2.");
    assert.deepEqual(errors, []);
  });
}

const REPORT = `**Version B** won. Details:
### Results
- **animator-b**: [version B](https://example.com/b), file \`out/b_final.mp4\`
  - 38 seconds
- critic: bolder on a phone

1. Pick an idea
2. Write the hook

| Version | Score |
| --- | --- |
| A | 7 |
| B | 9 |

\`\`\`
npm run render
\`\`\`
<img src=x onerror="window.hacked=1"> [bad](javascript:alert) 2 * 3 * 4 snake_case_name https://example.com/end.`;
for (const width of [360, 768, 1440]) {
  test(`a formatted answer is shown as lists, tables and links at ${width} px`, async () => {
    const {page, errors} = await open(width, withDatabase);
    await page.addScriptTag({content: `window.reply = p => p.startsWith("This is a busy") ? undefined : ${JSON.stringify(JSON.stringify({say: REPORT, next: [], task: null}).replaceAll("\\n", "\n"))}`});
    await openTeamFile(page);
    await page.click("#open");
    await page.fill("#t", "report");
    await page.press("#t", "Enter");
    const m = page.locator("#list .msg:not(.me) .txt", {has: page.locator("table")}).first();
    await m.waitFor({timeout: 25000});
    const has = async (sel, texts) => assert.deepEqual(await m.locator(sel).allTextContents(), texts);
    await has("h5", ["Results"]);
    await has("ul ul li", ["38 seconds"]);
    await has("ol li", ["Pick an idea", "Write the hook"]);
    await has("strong", ["Version B", "animator-b"]);
    await has("code", ["out/b_final.mp4"]);
    await has("pre", ["npm run render"]);
    await has("td", ["A", "7", "B", "9"]);
    assert.deepEqual(await m.locator("a").evaluateAll(a => a.map(x => x.href)), ["https://example.com/b", "https://example.com/end"]);
    assert.match(await m.textContent(), /<img src=x onerror="window\.hacked=1"> \[bad\]\(javascript:alert\) 2 \* 3 \* 4 snake_case_name/);
    assert.equal(await m.locator("img").count(), 0);
    assert.equal(await page.evaluate(() => window.hacked), undefined);
    await noSidewaysScroll(page);
    assert.deepEqual(errors, []);
  });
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
