// Records a page as docs/images/{name}.gif and .mp4. Needs ffmpeg
import {execFileSync} from "node:child_process";
import {mkdir, mkdtemp, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";

const out = new URL("../docs/images/", import.meta.url), at = name => fileURLToPath(new URL(name, out));

export async function record(page, name, {width = 960} = {}, act) {
  await mkdir(out, {recursive: true});
  const tmp = await mkdtemp(join(tmpdir(), "demo-")), frames = [];
  try {
    // A picture as often as the browser can, each shown for as long as it really stood
    let on = true;
    const recorder = (async () => {
      while (on) {
        const t = Date.now(), file = join(tmp, `${String(frames.length).padStart(5, "0")}.jpg`);
        await page.screenshot({path: file, type: "jpeg", quality: 95, caret: "initial"});
        frames.push({file, t});
        await new Promise(r => setTimeout(r, Math.max(0, 80 - (Date.now() - t))));
      }
    })();
    try { await act(); } finally { on = false; await recorder; }

    const list = frames.map((f, i) => `file '${f.file}'\nduration ${(((frames[i + 1]?.t ?? f.t + 80) - f.t) / 1000).toFixed(3)}`).join("\n") + `\nfile '${frames.at(-1).file}'\n`;
    await writeFile(join(tmp, "list.txt"), list);
    const ffmpeg = (...args) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(tmp, "list.txt"), ...args]);
    ffmpeg("-vf", "fps=25", "-c:v", "libx264", "-crf", "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart", at(`${name}.mp4`));
    ffmpeg("-vf", `fps=10,scale=${width}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`, at(`${name}.gif`));
    console.log(`${name}: ${frames.length} pictures, ${((frames.at(-1).t - frames[0].t) / 1000).toFixed(1)} s`);
  } finally {
    await rm(tmp, {recursive: true, force: true});
  }
}
