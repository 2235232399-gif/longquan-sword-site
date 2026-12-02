const fs = require("fs");
const path = require("path");

const dir = __dirname;
const assets = JSON.parse(
  fs.readFileSync(path.join(dir, "generated", "assets.json"), "utf8"),
);
const outDir = path.resolve(
  dir,
  "..",
  "..",
  "..",
  "public",
  "sites",
  "luoyangyouyijia",
  "t",
);
fs.mkdirSync(outDir, { recursive: true });

const base = "https://luoyangyouyijia.com/baojian/";
const ua =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const manifest = {};
let done = 0;
let failed = 0;

async function download(asset, attempt = 1) {
  const name = path.basename(asset);
  const dest = path.join(outDir, name);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) {
    manifest[asset] = { file: name, type: "cached" };
    done++;
    return;
  }
  const url = base + "assets/t/" + name;
  try {
    const res = await fetch(url, {
      headers: { "user-agent": ua, accept: "image/avif,image/webp,image/*,*/*" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = res.headers.get("content-type") || "";
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length) throw new Error("empty body");
    fs.writeFileSync(dest, buf);
    manifest[asset] = { file: name, type, bytes: buf.length };
  } catch (err) {
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, 400 * attempt));
      return download(asset, attempt + 1);
    }
    failed++;
    manifest[asset] = { error: String(err) };
  } finally {
    done++;
    if (done % 50 === 0 || done === assets.length) {
      console.log(`${done}/${assets.length} downloaded, ${failed} failed`);
    }
  }
}

async function main() {
  const queue = assets.slice();
  const workers = Array.from({ length: 10 }, async () => {
    while (queue.length) {
      const asset = queue.shift();
      await download(asset);
    }
  });
  await Promise.all(workers);
  fs.writeFileSync(
    path.join(dir, "generated", "thumb-manifest.json"),
    JSON.stringify(manifest, null, 2),
  );
  const types = {};
  for (const v of Object.values(manifest)) {
    types[v.type || v.error] = (types[v.type || v.error] || 0) + 1;
  }
  console.log(JSON.stringify({ total: assets.length, failed, types }, null, 2));
}

main();
