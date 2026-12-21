import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
const src = "assets-src/__l5e";
const dest = "public/__l5e";
const groups = new Map();
async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p);
    else {
      const m = p.match(/^(.*\.b64)(?:\.part(\d+))?$/);
      if (m) {
        if (!groups.has(m[1])) groups.set(m[1], []);
        groups.get(m[1]).push([Number(m[2] ?? 0), p]);
      }
    }
  }
}
await walk(src);
for (const [base, parts] of groups) {
  parts.sort((a, b) => a[0] - b[0]);
  const text = (await Promise.all(parts.map(([, p]) => readFile(p, "utf8")))).join("");
  const out = path.join(dest, path.relative(src, base).slice(0, -4));
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, Buffer.from(text, "base64"));
}
console.log(`Restored ${groups.size} Lovable assets to public/__l5e`);
