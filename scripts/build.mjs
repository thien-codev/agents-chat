// Puts src/styles.css and src/app.js into src/index.html and writes dist/index.html, the one file that gets published.
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

const root = new URL("../", import.meta.url);
const read = p => readFile(new URL(p, root), "utf8");

export async function build() {
  const [html, css, js] = await Promise.all(["src/index.html", "src/styles.css", "src/app.js"].map(read));
  const put = (page, marker, text) => {
    if (page.split(marker).length !== 2) throw new Error(`src/index.html must contain ${marker} exactly once`);
    return page.replace(marker, () => text);
  };
  if (/<\/script/i.test(js)) throw new Error("src/app.js must not contain </script");
  return put(put(html, "/* styles.css */", css), "/* app.js */", js);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const page = await build();
  await mkdir(new URL("dist/", root), {recursive: true});
  await writeFile(new URL("dist/index.html", root), page);
  console.log(`dist/index.html, ${Buffer.byteLength(page)} bytes`);
}
