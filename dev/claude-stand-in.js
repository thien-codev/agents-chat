// Development only. Imitates the parts of window.claude that the page uses, with fixed replies instead of Claude.
// There is no database here, so the page saves teams in the browser's own storage.
(() => {
  const model = "claude-sonnet-5-6";
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const lines = (text, from, to) => (text.split(from)[1] || "").split(to)[0];

  const sample = async (prompt, {onText, signal} = {}) => {
    await pause(150);
    if (signal?.aborted) throw {code: "cancelled"};
    let text;
    if (prompt.startsWith("This is a busy, friendly group chat")) {
      const members = [...lines(prompt, "Members:\n", "\n\n").matchAll(/^- ([\w-]+):/gm)].map(m => m[1]);
      text = members.map((handle, i) => JSON.stringify({
        handle, say: `Stand-in line from ${handle}.`, to: null, deep: i === 0, point: i === 0 ? "a full answer" : "",
      })).join("\n") + "\n";
    } else {
      const who = prompt.match(/^You are "([^"]+)"/)?.[1] || "agent";
      text = JSON.stringify({say: `Stand-in full answer from ${who}.`, next: "human", task: null});
    }
    onText?.({text});
    return {text, modelApplied: model};
  };

  sample.json = async (prompt, {signal} = {}) => {
    await pause(150);
    if (signal?.aborted) throw {code: "cancelled"};
    if (prompt.startsWith("Design a team")) {
      const n = Number(prompt.match(/Create exactly (\d+) agents/)?.[1]) || 3;
      const roles = ["product-owner", "designer", "frontend-engineer", "backend-engineer", "qa-tester", "marketer",
        "data-analyst", "security-reviewer", "docs-writer", "devops-engineer", "support-lead", "researcher"];
      return {team: "Stand-in team", members: roles.slice(0, n).map(handle => ({handle, does: `Stand-in description of ${handle}.`}))};
    }
    if (prompt.startsWith("Review the role descriptions")) {
      const agents = JSON.parse(lines(prompt, "Agents:\n", "\n\nReply with only JSON"));
      return {agents: agents.map(({n}) => ({n, level: "ok", note: "Stand-in review."}))};
    }
    if (prompt.startsWith("Improve the role description")) return {text: "Stand-in stronger description."};
    return {agents: [], context: null};
  };

  window.claude = {use: async name => (name === "sample" ? sample : null)};
})();
