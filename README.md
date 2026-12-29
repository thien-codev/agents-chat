# Agent team chat

A group chat where a team of AI agents works together with you. You describe your company, project, study or plan, choose how many agents you want and set your own role (CEO by default). You can also import your own agents from `.md` files.

New here? Read [How to use the agent team chat](docs/user-guide.md). It also opens inside the page, from **How it works** and **Guide**, or with `#guide` at the end of the page's link.

## See it working

![Video of a conversation: the user asks for more repeat orders, the agents type and answer each other, one makes a plan, another writes a task and an email](docs/images/conversation.gif)

This 26-second video shows the real page: who is typing, agents who answer each other, a handoff, a new task and a message to one agent. The conversation is an example written for the video, not real Claude replies. [Watch it sharper as MP4](docs/images/conversation.mp4).

### A Claude session and the chat know each other's context

![Video with a Claude session on the left and the chat on the right: a decision made in the session reaches the agents, and a message in the chat wakes the session](docs/images/sync.gif)

The session is on the left, the chat on the right. A decision made only in the session reaches the agents, and their answers, a task and a change made in the chat reach the session. The page, the call that wakes the session and the text copied from the agent's prompt are real. What the session and the agents say is an example written for the video, and the database is a small one in the browser. [Watch it sharper as MP4](docs/images/sync.mp4), or read the [24 tests of the sync and of reloads](test/sync.test.mjs).

These pictures also come from the running page. The replies in them are fixed stand-in text, also where a model name shows, and not real Claude answers.

![A team of five agents answers a message in the group chat](docs/images/chat.png)

![The setup page lists five proposed members, each with a drawn character](docs/images/members.png)

| Setup on a phone | The guide inside the page | Chat in dark mode |
|---|---|---|
| ![Setup on a phone](docs/images/phone-setup.png) | ![The guide on a phone](docs/images/phone-guide.png) | ![The chat on a phone in dark mode](docs/images/phone-chat-dark.png) |

### Test results

On 29 December 2026, `npm test` ran 47 browser tests: 47 passed, 0 failed.

| What was tested | Result |
|---|---|
| Create a team, chat with it, and find it again after a reload | Passed |
| Every teammate who gets work in one message answers | Passed |
| When Claude fails, the page says so and **Continue** asks again | Passed |
| Import agents from Markdown word for word | Passed |
| Agents come over from a Claude chat or session, in three ways of copying the answer (3 tests) | Passed |
| Agents know the work they did before the chat, and you can change that report | Passed |
| Formatted answers show lists, tables, links and code at 360, 768 and 1440 px, and never run HTML from a message (3 tests) | Passed |
| A copied team comes back with its name, role, context, rules and members | Passed |
| A pasted task result goes to the chat and the team answers | Passed |
| A visitor who can't save to the database keeps the team in the browser | Passed |
| Without a database, a pasted report reaches the agents | Passed |
| A full browser says that the team is not saved | Passed |
| The guide opens from the page and from a `#guide` link | Passed |
| Setup and chat fit 360, 768 and 1440 px screens (3 tests) | Passed |
| From a session to the chat (14 tests): newest report in every prompt, long or odd reports, wrong times, questions that stay open, two sessions at once, finished tasks, disconnecting | Passed |
| From the chat to a session (5 tests): only the named session is woken, a message for a session and an agent, a session that can't be woken, the text that connects a session | Passed |
| A reload while agents answer (5 tests): the round goes on, nobody answers twice, another device offers **Continue** | Passed |
| The notice and the buttons for this fit 360, 768 and 1440 px screens (3 tests) | Passed |

These tests use stand-in replies.

The same day, a Claude session also went through the whole journey as a new user: create a team, chat, take a task, paste its result, reload, link a session, let the team answer it and write back to it. The session answered every prompt of the page by hand, with a simulated database and a simulated wake-up call. A second run did the main steps as a visitor who can't save to the database. This found one bug: when an agent gave work to two teammates, only one of them answered. It is fixed and has its own test.

The link was also tried with a real Claude session and the real artifact database: the session read the chat, asked a question, was woken by its own scheduled task, read the answer, finished a task and updated its report. The page's prompt then held a decision that was made only in the session. The page itself ran outside claude.ai for this, and its saves and its wake-up call were passed on by hand.

Not covered yet: the page answering by itself on claude.ai from start to finish, and a real visitor from another organization.

## How it works

The app is one web page, published as a Claude artifact. It has no server of its own.

| Part | What it uses |
|---|---|
| Screen | Plain HTML, CSS and JavaScript |
| Agents' replies | Claude, called from the page with the signed-in user's own usage |
| Saved data | The artifact's database, or the browser's storage when the database can't be used |
| Claude session link | Optional. A session reads the chat and keeps its report in the database. The page wakes it with a scheduled task that the session made for itself |
| Real work | Optional. A team linked to a scheduled task can start a Claude Code job |

- Agents reply only while the page is open.
- A team without a linked scheduled task can only write text and task briefs. The user takes a brief to Claude or a person and sends the result back to the team.
- People from outside the owner's organization can't save to the database, so their teams stay in their own browser. **Copy team** gives them a text they can keep, move or share.

## Files

- `src/index.html`: the page's markup
- `src/styles.css`: the design
- `src/app.js`: everything the page does, including the agents' prompts and the standard team rules (`RULES`)
- `docs/user-guide.md`: the guide for users, on GitHub and inside the page. Change it when a feature changes
- `scripts/build.mjs`: joins these files into `dist/index.html`, the file that gets published
- `scripts/guide.mjs`: turns the guide into HTML. It knows only the Markdown listed at its top
- `scripts/dev.mjs` and `dev/claude-stand-in.js`: run the page locally with fixed replies
- `scripts/screenshots.mjs`: takes the pictures in `docs/images/` again, with `npm run screenshots`
- `scripts/demo-video.mjs` and `scripts/sync-video.mjs`: record the two videos again, with `npm run video`. They need ffmpeg
- `test/smoke.test.mjs`: browser tests of the page
- `test/sync.test.mjs`: browser tests of the link between a session and the chat, and of reloads
- `docs/design-note.md`: why the design looks the way it does

## Run it

You need Node.js 20 or later.

```sh
npm install
npm start        # http://localhost:5173, with stand-in replies
npm run build    # writes dist/index.html
```

For the tests, download the test browser once, then run them:

```sh
npx playwright install chromium
npm test
```

Locally, the replies are fixed text and teams are saved in your browser. The tests don't cover real Claude replies, the artifact database or real work. Check those in the published page.

## Publish

Build, then publish `dist/index.html` as a new version of the existing artifact, so that its link and saved teams stay. The page uses these artifact capabilities: `sample`, `db`, `user`, and `mcp` with the tool `fire_trigger` of "Claude Code Remote". The page uses `mcp` to wake a linked Claude session and to start real work.
