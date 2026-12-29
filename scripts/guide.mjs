// Turns docs/user-guide.md into the guide inside the page. It knows only the Markdown that the guide uses:
// ## sections, ### headings, paragraphs, - and 1. lists, ``` blocks, **bold**, `code` and https links.
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = s => esc(s)
  .replace(/`([^`]+)`/g, "<code>$1</code>")
  .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
  .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

export function guideHtml(md) {
  const out = [];
  let list = "", para = [], code = null, sections = 0;
  const endPara = () => { if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`); para = []; };
  const endList = () => { if (list) out.push(`</${list}>`); list = ""; };
  for (const line of md.split(/\r?\n/)) {
    if (line.startsWith("```")) {
      if (code) { out.push(`<pre>${esc(code.join("\n"))}</pre>`); code = null; }
      else { endPara(); endList(); code = []; }
      continue;
    }
    if (code) { code.push(line); continue; }
    const heading = line.match(/^(#{1,3}) (.+)/), item = line.match(/^(-|\d+\.) (.+)/);
    if (heading) {
      endPara(); endList();
      if (heading[1].length === 2) out.push(`${sections++ ? "</div></details>\n" : ""}<details${sections === 1 ? " open" : ""}><summary>${inline(heading[2])}</summary><div>`);
      else if (heading[1].length === 3) out.push(`<h4>${inline(heading[2])}</h4>`);
    } else if (item) {
      endPara();
      const kind = item[1] === "-" ? "ul" : "ol";
      if (list !== kind) { endList(); out.push(`<${kind}>`); list = kind; }
      out.push(`<li>${inline(item[2])}</li>`);
    } else if (line.trim()) { endList(); para.push(line.trim()); }
    else endPara();
  }
  if (code) throw new Error("docs/user-guide.md has a ``` block that never ends");
  endPara(); endList();
  return out.join("\n") + (sections ? "\n</div></details>" : "");
}
