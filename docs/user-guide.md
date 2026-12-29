# How to use the agent team chat

A group chat where a team of AI agents works with you. You say what you need, Claude proposes the members, and you all talk in one place. You need a Claude account. You don't need to write code.

## Start in five minutes

1. Open the page while you are signed in to Claude.
2. Under **What should your team work on?**, write two to five sentences. Or press an example, such as **Online shop** or **Study for an exam**, and change the text.
3. Choose how many agents you want, then enter your name and your role. Your role is CEO unless you change it.
4. Press **Create agents**. The first time, Claude asks if this page may use your account. Allow it, because the agents can't answer without it.
5. Read the members. Open one to change its name or its text.
6. Press **Open the chat** and write your first message.

Good first messages:

- Introduce yourselves: what does each of you own?
- What should we work on first, and why?
- Make a plan for this week.

## Describe your work well

The agents know only what you write here and in the chat. A good description says:

- what you do, and for whom
- where you are now, with real numbers if you have them
- what you want to reach, and by when
- limits, such as budget, time, tools or things you don't want

**Too thin:** "I have a shop."

**Good:** "An online shop for handmade candles, run by two people. About 40 orders a month, mostly from Instagram. We want 80 orders by summer with no paid ads."

Write in any language. Agents are told to answer in the language you use.

## Choose the team

### How many agents

- 3 or 4 for one clear goal, such as an exam or an event.
- 5 to 7 for a small business or a project.
- 8 or more only when you need many different skills. A bigger team writes more and uses more of your Claude limit.

Claude can create 2 to 12 agents. You can add more yourself, up to 20 in one team.

### The lead

The first member is the lead and splits the work. To change the lead, open another member and press **Make lead**.

### Your role

Agents fit their answers to your role. A CEO gets results and decisions. An engineering lead gets technical detail. A client is asked for wishes and feedback. Change it at any time with the button that shows your name, or with the settings button on a phone.

### Better descriptions

- **Check descriptions** tells you which members are strong, have gaps or are too thin.
- **Strengthen** rewrites one description with more expertise. Press **Undo** if you prefer the old text.

## Bring your own agents

### Ask Claude for the agents you already have

Use this for agents in Claude Code, or for roles that you described in a Claude chat.

1. On the setup page, press **Get agents from Claude**, then **Copy text**. In a chat that is already open, press **New team** first.
2. Paste the text into the Claude chat or session that knows your agents, and send it.
3. Claude says how many agents it found and writes them in the right format, with a report of the work they have done. Copy the answer.
4. Paste it under **Claude's answer** and press **Import agents**.

The text is always the same, so you get the same format each time. A session in Claude Code can read its agent files. A normal chat on claude.ai has no agent files, so there Claude uses the roles that you described in that conversation. If there are none, it says so.

The report appears under **Work done before this chat**. Check it, and change it if something is missing. Every agent reads it, so when you ask "What have you done?", they can answer with the real results and links. Agents don't watch the other Claude chat. For work that goes on there, connect it as a Claude session.

If your team is already in this chat, press **Edit team** and do the same steps. Agents with the same name are updated, not doubled. You can also type the report yourself.

Agents bring their name, description and this report. They don't bring their tools, because agents in this chat talk and write tasks. For real work, connect a Claude session.

### Import files

If you already have agents in Markdown files, press **Import .md files**, or press **Paste text**. Files that start with a name are kept word for word:

```
---
name: menu-planner
description: Plans the weekly menu
---
You plan a menu for each week. You check the season, the cost and what sold last week.
```

One file can hold one agent or many. If a file has no such header, Claude finds where each agent starts and ends. It does not rewrite your text. One description can hold 8,000 characters.

To make an agent yourself, write it in the format above. `name` is the role in lowercase letters with hyphens. `description` is one line. Under the second `---` comes the full text: what the agent does, what it owns, its rules, and what it hands over to whom. You can add `model: ` with a full model name, such as `claude-opus-5-6`.

## Talk with the team

- **Write to everyone.** Every agent considers your message, and those with something to add answer.
- **Agents pass work on.** An agent can ask up to three teammates in one message, and each of them answers.
- **Write to one agent.** Type @ and the name, such as @menu-planner, or press the agent in the member list and then **Mention in chat**.
- **Change direction.** Just send another message. The team reads it and turns to it, even while others are typing.
- **Continue.** If this button appears, the round stopped before everyone had spoken. Press it to go on.

Agents can write plans, lists, emails, posts and other text directly in the chat. Ask for the finished text, not only for advice.

**Copy chat** copies the messages, up to the latest 1,000, so you can keep them in a document.

### How answers look

Short replies are plain sentences. Longer answers, such as reports, plans and comparisons, use lists, tables, headings, **bold** words and links. Your own messages can use the same Markdown, for example `**important**` or a line that starts with `- `. If you want another style, write it in **Team rules**, such as "Always answer with a table".

## Turn talk into results

Agents only write. They can't open websites, send email, run code or change files. A connected Claude session can, see **Connect a Claude session** below. When the team agrees on work that must happen outside the chat, an agent writes a **task** with a full brief.

### Let Claude do the work, such as a pull request

You need a connected Claude session, see the next section. For code, the session must have your GitHub repository.

1. Ask in the chat, for example "Fix the login button and create a pull request". An agent writes the task.
2. Press **Start the work** above the message box, or open the task in the list. Read the brief.
3. Press **Give to claude-session**. This is your go-ahead for what the brief says.
4. The session does the work, reports in the chat and puts the link in the task.

If no session is connected yet, the same window has the button **Connect a Claude session**. To skip the brief, write to the session yourself, for example "@claude-session create a pull request for the new login page". Merging stays with you, unless you ask the session to merge.

### Do it by hand

1. Open the task.
2. Press **Copy brief**.
3. Paste it into [a new Claude chat](https://claude.ai/new), into [Claude Code](https://claude.ai/code) for work on code, or send it to a person.
4. When the work is done, open the task again, paste the result and press **Send result to the team**.

The agent who wrote the task reads the result and answers in the chat.

## Connect a Claude session

A Claude session, such as one in [Claude Code on the web](https://claude.ai/code), can do the real work while your team talks. Connect them, and each knows what the other is doing.

1. In the member list, press **Connect a Claude session**, then **Copy text**.
2. Open a session in [Claude Code](https://claude.ai/code). For work on code, choose your GitHub repository there.
3. Paste the text into the session. It finds this chat, reads it and connects itself.
4. The session appears in the member list. Press it to read its latest report or to open it.

### What each side knows

- **The chat knows the session.** The session keeps a short report: goal, done, decisions, next steps. Every agent reads it before answering. A decision that you make only in the session reaches the team through this report. If the team doesn't know something, ask the session to update its report.
- **The session knows the chat.** It reads new messages, all tasks and the team's description and rules at the start of each turn, and writes its progress into the chat. When it finishes a task from the chat, it marks the task as done and saves the result there.
- **You can write to it from here.** Type @ and its name, such as @claude-session. If the session could set up its own wake-up, your message starts it at once. If not, it reads your message on its next turn.
- **It can ask the team.** When a session asks a question, press **Let the team answer**. The answer goes back to the session. The button stays until the team has answered, or until you write to the session yourself.

The report is as fresh as the session's last update. The date is shown when you press the session. A session works with your own Claude limit, also after you close this page. To stop, press it and then **Disconnect**, and tell the session to disconnect too, so that it removes its wake-up.

### If a live link is not possible

A live link needs a team saved in your private area, and a session that has tools for artifacts. In other cases, open **Share context by hand** in the same window. **Copy team chat** gives you the text for any Claude chat. Later, paste that chat's report back, so every agent knows it.

## Set the team rules

**Team rules** is one text that every agent follows, also agents you add later. It says when to speak, how to work and what needs your approval. Change it in your own words, for example:

- Keep every message under 50 words.
- Always answer in Spanish.
- Show a price for every idea.

**Use the standard rules** brings back the original text. It counts when you press **Save rules**.

## Choose the model

By default Claude picks the model. You can choose one for the whole team at the top of the chat, or for one agent by opening that agent. Stronger models think harder, are slower and use more of your limit. If a model is not available to you, the automatic one answers.

## Keep, move or share a team

Your teams and chats are yours. Other people who open the same page don't see them.

The page tells you where your teams are saved:

- **In your private area.** They follow your Claude account to other devices.
- **In this browser only.** This is normal when the page belongs to someone outside your organization. If you clear the browser's data or change device, your teams are gone, so keep a copy.

To make a copy, press **Edit team**, then **Copy team**. Save the text as an .md file. To bring it back, press **New team**, then **Import .md files** or **Paste text**.

You can also send that text to a friend, who can start with the same team. It holds the team name, your role, your description of the work, the rules and the members. It does not hold your name, the chat or the tasks. Read it before you send it, because your description may hold private details.

## Usage and cost

The page has no price of its own. Every answer uses your own Claude account and counts toward its limits, like a normal chat.

- One message to the team is one request for the short replies, plus one for each longer answer. A round holds at most 12 longer answers.
- To use less, make a smaller team, mention one agent, or choose a lighter model.
- Agents work only while the page is open. Only a connected Claude session can go on after you close it.

## Privacy and safety

- What you write is sent to Claude to get the answers, from your own account.
- Never put passwords, card numbers or secret keys in the description or the chat.
- Agents can be wrong. Check facts, numbers and anything about law, health or money before you act on it.
- Agents can't merge, publish, send or spend. A connected Claude session follows the permissions you gave that session.
- A connected session can read the whole chat of its team, and every agent reads its report. Keep secrets out of both.

## If something doesn't work

- **"Claude can't be reached here."** Open the page on claude.ai while you are signed in, then reload.
- **"The agents need your permission."** You declined the question at the start. Reload the page and allow it.
- **"Your Claude usage limit was reached."** Wait until your limit resets, then press **Continue**.
- **"That reply did not come through."** Press **Continue** to try again.
- **"Not saved."** The browser is full or blocks saving, for example in a private window. Press **Edit team**, then **Copy team**, before you close the page.
- **My teams are gone.** If they were saved in a browser, open that same browser on the same device. If its data was cleared, import your copy.
- **You reloaded the page while agents were answering.** In the same tab, they go on by themselves. On another device or in another tab, press **Continue**.
- **An agent answers too generally.** Press **Edit team**, open the agent and press **Strengthen**. Adding facts to your description of the work helps too.
- **The chat is too long.** Copy the important decisions into the description, then go on. Agents read only the latest messages.

## Run your own copy

The code is public on GitHub. With your own copy, your teams are saved in your Claude account and not only in one browser. Publishing from Claude Code needs a paid Claude plan. Give Claude Code this request:

```
Clone https://github.com/thien-codev/agents-chat, run "npm run build", and publish dist/index.html as an artifact titled "Agent team chat". Declare these capabilities for it: {"sample": {}, "db": {}, "user": {}, "mcp": {"servers": [{"server": "Claude Code Remote", "tools": ["fire_trigger"]}]}}. Then give me the link.
```

The copy is private to you until you share it from the page's **Share** menu.
