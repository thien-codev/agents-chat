// Serves the page on this computer with a stand-in for Claude. It rebuilds on every reload.
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {build} from "./build.mjs";

export function serve(port) {
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, "http://localhost").pathname;
    try {
      if (path === "/claude-stand-in.js") {
        res.setHeader("content-type", "text/javascript; charset=utf-8");
        res.end(await readFile(new URL("../dev/claude-stand-in.js", import.meta.url)));
      } else if (path === "/") {
        res.setHeader("content-type", "text/html; charset=utf-8");
        res.end((await build()).replace("<head>", () => '<head><script src="/claude-stand-in.js"></script>'));
      } else {
        res.statusCode = 404;
        res.end("Not found");
      }
    } catch (e) {
      res.statusCode = 500;
      res.end(String(e));
    }
  });
  return new Promise((resolve, reject) => server.once("error", reject).listen(port, "127.0.0.1", () => resolve(server)));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await serve(Number(process.env.PORT) || 5173);
  console.log(`Agent team chat with stand-in replies: http://localhost:${server.address().port}`);
}
