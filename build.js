// Build playlist.m3u from the iptv-org lists in src/.
// Each channel keeps its attributes; only group-title is replaced.

const fs = require("fs");

const groups = [
  ["src/ci.m3u", "Côte d'Ivoire"],
  ["src/fra.m3u", "France / francophone"],
  ["src/sports.m3u", "Sport"],
  ["src/movies.m3u", "Films"],
  ["src/series.m3u", "Séries"],
];

const out = ["#EXTM3U"];

for (const [file, group] of groups) {
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.startsWith("#EXTINF")) continue;

    let extinf;
    if (/group-title="[^"]*"/.test(line)) {
      extinf = line.replace(/group-title="[^"]*"/, `group-title="${group}"`);
    } else {
      const comma = line.lastIndexOf(",");
      const head = line.slice(0, comma);
      const name = line.slice(comma);
      extinf = `${head} group-title="${group}"${name}`;
    }
    out.push(extinf);

    // Next non-empty line is the stream URL.
    let j = i + 1;
    while (j < lines.length && lines[j].trim() === "") j++;
    if (j < lines.length && !lines[j].startsWith("#")) {
      out.push(lines[j].trim());
      i = j;
    }
  }
}

process.stdout.write(out.join("\n") + "\n");
