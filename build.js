// Build playlist.m3u from the iptv-org lists in src/.
// - replace group-title with the group name
// - deduplicate by exact URL, keeping the first group in order
// - keep only streams that answer with a HLS playlist

const fs = require("fs");
const { spawn } = require("child_process");

const groups = [
  ["src/ci.m3u", "Côte d'Ivoire"],
  ["src/fra.m3u", "France / francophone"],
  ["src/sports.m3u", "Sport"],
  ["src/movies.m3u", "Films"],
  ["src/series.m3u", "Séries"],
];

const CONCURRENCY = 40;
const MAX_BYTES = 4000;

// Test one URL: keep the first 4000 bytes of the answer.
function probe(url) {
  return new Promise((resolve) => {
    const child = spawn("curl", ["-s", "-L", "-m", "12", "--max-filesize", "300000", url]);
    let out = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), 15000);

    child.stdout.on("data", (chunk) => {
      out += chunk.toString("utf8");
      if (out.length >= MAX_BYTES) {
        out = out.slice(0, MAX_BYTES);
        child.stdout.destroy();
        child.kill("SIGKILL");
      }
    });
    child.on("close", () => {
      clearTimeout(timer);
      resolve(out);
    });
    child.on("error", () => {
      clearTimeout(timer);
      resolve("");
    });
  });
}

function parse(file, group) {
  const entries = [];
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.startsWith("#EXTINF")) continue;

    let extinf;
    if (/group-title="[^"]*"/.test(line)) {
      extinf = line.replace(/group-title="[^"]*"/, `group-title="${group}"`);
    } else {
      const comma = line.lastIndexOf(",");
      extinf = `${line.slice(0, comma)} group-title="${group}"${line.slice(comma)}`;
    }

    let j = i + 1;
    while (j < lines.length && lines[j].trim() === "") j++;
    if (j >= lines.length || lines[j].startsWith("#")) continue;

    entries.push({ group, extinf, url: lines[j].trim() });
    i = j;
  }
  return entries;
}

async function main() {
  // 1. Parse, in group order.
  const entries = [];
  for (const [file, group] of groups) entries.push(...parse(file, group));

  // 2. Deduplicate by exact URL, keep the first group in order.
  const seen = new Set();
  const unique = [];
  for (const e of entries) {
    if (seen.has(e.url)) continue;
    seen.add(e.url);
    unique.push(e);
  }

  // 3. Test, 40 at a time.
  const kept = [];
  let next = 0;
  async function worker() {
    while (next < unique.length) {
      const i = next++;
      const e = unique[i];
      const body = await probe(e.url);
      if (body.includes("#EXTM3U") || body.includes("#EXT-X-")) kept[i] = e;
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  // 4. Write.
  const live = kept.filter(Boolean);
  const out = ["#EXTM3U"];
  for (const e of live) out.push(e.extinf, e.url);
  process.stdout.write(out.join("\n") + "\n");

  for (const [, group] of groups) {
    const total = unique.filter((e) => e.group === group).length;
    const ok = live.filter((e) => e.group === group).length;
    process.stderr.write(`${group}: ${ok}/${total}\n`);
  }
  process.stderr.write(`total: ${live.length}/${unique.length}\n`);
}

main();
