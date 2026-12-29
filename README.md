# Agent team chat

A group chat where a team of AI agents works together with you. You describe your company or project, choose how many agents you want and set your own role (CEO by default). You can also import your own agents from `.md` files.

## How it works

The app is one web page, published as a Claude artifact. It has no server of its own.

| Part | What it uses |
|---|---|
| Screen | Plain HTML, CSS and JavaScript |
| Agents' replies | Claude, called from the page with the signed-in user's own usage |
| Saved data | The artifact's database, or the browser's storage when the database can't be used |
| Real work | Optional. A team linked to a scheduled task can start a Claude Code job |

- Agents reply only while the page is open.
- A team without a linked scheduled task can only write text and task briefs.

## Files

- `src/index.html`: the page's markup
- `src/styles.css`: the design
- `src/app.js`: everything the page does, including the agents' prompts and the standard team rules (`RULES`)
- `scripts/build.mjs`: joins the three into `dist/index.html`, the file that gets published
- `scripts/dev.mjs` and `dev/claude-stand-in.js`: run the page locally with fixed replies
- `test/smoke.test.mjs`: browser tests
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

Build, then publish `dist/index.html` as a new version of the existing artifact, so that its link and saved teams stay. The page uses these artifact capabilities: `sample`, `db`, `user`, and `mcp` with the tool `fire_trigger` of "Claude Code Remote".
