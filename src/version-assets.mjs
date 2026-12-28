// Keep the deployed HTML tied to the exact CSS and JavaScript from this build.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const versioned = html.replace(
  /((?:href|src)=")([\w./-]+\.(?:js|css|svg))(?:\?v=[a-f0-9]+)?"/g,
  (_, prefix, path) => {
    const digest = createHash("sha256").update(readFileSync(path)).digest("hex");
    return prefix + path + "?v=" + digest.slice(0, 12) + '"';
  },
);
if (html !== versioned) writeFileSync("index.html", versioned);

// Preserve bundled license notices without generator-specific trailing whitespace.
const notices = "assets/app.js.LEGAL.txt";
if (existsSync(notices)) writeFileSync(notices, readFileSync(notices,"utf8").replace(/[ \t]+$/gm,""));
