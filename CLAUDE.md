# Agent team chat

Read README.md first for the structure and commands.

- This repository is public. Never commit names, artifact links, scheduled task ids, saved teams, chat messages or code from other repositories.
- Edit `src/`, never `dist/`. Run `npm test` before you commit.
- Check every UI change at 360, 768 and 1440 px, in light and dark.
- The page must stay one self-contained file after the build. Don't add a framework or a runtime dependency without asking.
- When `src/app.js` starts using a new Claude capability or changes a prompt's opening words, update `dev/claude-stand-in.js` too.
- When a feature changes, update `docs/user-guide.md`. It is also the guide inside the page.
- Pull requests go to `develop`.
