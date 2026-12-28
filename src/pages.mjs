// Writes the search pages. `node src/pages.mjs --daily` rewrites only /today/ and /tomorrow/.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createCalendar, fromPublished, shift, towns } from "./app/core.js";
import * as R from "./pages/render.js";

const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const data = fromPublished({
  calendar: json("2027/calendar.json"), bank: json("2027/bank.json"), hijri: json("data/hijri.json"),
  extra: json("data/extra-holidays.json"), next: json("2028/calendar.json"),
});
const P = createCalendar(data);
const today = process.env.TODAY || P.today;
const version = (f) => (existsSync(f) ? "?v=" + createHash("sha256").update(readFileSync(f)).digest("hex").slice(0, 12) : "");
const attr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const written = [];

function page(path, { title, description, body, kind = "", data: extra = "", month = 0 }) {
  const root = "../".repeat(path.split("/").filter(Boolean).length);
  const html = `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${attr(title)}</title>
<meta name="description" content="${attr(description)}">
<link rel="canonical" href="${R.SITE}${path}">
<meta property="og:title" content="${attr(title)}">
<meta property="og:description" content="${attr(description)}">
<meta property="og:url" content="${R.SITE}${path}">
<meta property="og:image" content="${R.SITE}assets/app-512.png">
<meta name="theme-color" content="#f5f0e3">
<link rel="icon" href="${root}icon.svg${version("icon.svg")}">
<link rel="stylesheet" href="${root}assets/app.css${version("assets/app.css")}">
<link rel="stylesheet" href="${root}assets/pages.css${version("assets/pages.css")}">
${kind ? `<script defer src="${root}assets/pages.js${version("assets/pages.js")}"></script>` : ""}
<script data-goatcounter="https://keralacal.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
</head>
<body class="page" data-root="${root}" data-page="${kind}"${extra}>
<div class="app">
<header><a class="brand" href="${root}"><img class="logo" src="${root}icon.svg${version("icon.svg")}" alt="" width="34" height="34">Kerala Calendar</a><a class="button small" href="${root}">Open app</a></header>
<main>
${body(root)}
</main>
<footer>
<nav>
<a href="${root}today/">Today</a> <a href="${root}tomorrow/">Tomorrow</a> <a href="${root}2027/">2027 holidays</a>
<a href="${root}2027/${R.MONTH_SLUGS[month]}/">Month calendar</a> <a href="${root}2027/bank-holidays/">Bank holidays</a> <a href="${root}2027/long-weekends/">Long weekends</a>
<a href="${root}malayalam-date-converter/">Date converter</a> <a href="${root}nakshatra-finder/">Birth star finder</a> <a href="${root}prayer-times/kozhikode/">Prayer times</a>
${R.festivals.map((f) => `<a href="${root}festivals/${f}/">${f[0].toUpperCase() + f.slice(1)} 2027</a>`).join(" ")}
</nav>
<p>Independently compiled from Government of Kerala publications. No ads.</p>
</footer>
</div>
</body>
</html>
`;
  mkdirSync(path, { recursive: true });
  writeFileSync(path + "index.html", html);
  written.push(path);
}

for (const [path, label, offset] of [["today/", "Today", 0], ["tomorrow/", "Tomorrow", 1]]) {
  const iso = shift(today, offset);
  page(path, {
    title: `${label} in Kerala: holiday, bank status and Malayalam date`,
    description: `Is ${label.toLowerCase()} a holiday in Kerala? Government office and bank status, Malayalam date, star, sunrise and prayer times.`,
    kind: "today",
    data: ` data-date="${iso}" data-offset="${offset}"`,
    month: P.year(iso) === 2027 ? P.mon(iso) : 0,
    body: (root) => R.dayBody(P, iso, { root, label }),
  });
}

if (!process.argv.includes("--daily")) {
  R.MONTH_SLUGS.forEach((name, m) => page(`2027/${name}/`, {
    title: `Kerala Calendar ${P.monthEn[m]} 2027: holidays and Malayalam dates (${P.monthMl[m]})`,
    description: `${P.monthEn[m]} 2027 Malayalam calendar with Kerala government holidays, bank holidays and stars.`,
    month: m,
    body: (root) => R.monthBody(P, 2027, m, { root, bankList: data.bankList }),
  }));
  page("2027/bank-holidays/", {
    title: "Kerala Bank Holidays 2027: full list (ബാങ്ക് അവധി)",
    description: "All Kerala bank holidays in 2027, including which days government offices stay open.",
    body: () => R.bankBody(P, data),
  });
  page("2027/long-weekends/", {
    title: "Long Weekends in Kerala 2027 and leave planner",
    description: "Kerala long weekends in 2027: which days to take as leave for the longest breaks.",
    body: (root) => R.weekendBody(P, { root }),
  });
  for (const f of R.festivals) {
    const name = f[0].toUpperCase() + f.slice(1);
    page(`festivals/${f}/`, {
      title: `${name} 2027 date in Kerala`,
      description: `When is ${name} in 2027? Kerala holiday dates, weekdays, Malayalam dates and bank status.`,
      body: (root) => R.festivalBody(P, f, { root }),
    });
  }
  page("malayalam-date-converter/", {
    title: "Malayalam Date Converter: English to Kollavarsham date and back",
    description: "Convert English dates to Malayalam dates and back for 2026 and 2027, with the star for each day.",
    kind: "converter",
    body: () => R.converterBody(),
  });
  page("nakshatra-finder/", {
    title: "Birth Star Finder: Malayalam nakshatra from date of birth (ജന്മനക്ഷത്രം)",
    description: "Find your Malayalam birth star from your date and time of birth. Runs on your device.",
    kind: "finder",
    body: () => R.finderBody(),
  });
  for (const town of Object.keys(towns)) {
    P.setTown(town);
    page(`prayer-times/${R.slug(town)}/`, {
      title: `Prayer Times ${town} 2027: Fajr, Dhuhr, Asr, Maghrib, Isha`,
      description: `Daily namaz times for ${town}, Kerala, for 2027.`,
      kind: "prayer",
      body: () => R.prayerBody(P, town),
    });
  }
  // build.py reads this list, so both write the same sitemap.
  writeFileSync("data/pages.json", JSON.stringify(written, null, 2) + "\n");
  const years = json("data/years.json");
  const urls = ["", ...Object.keys(years).filter((y) => !years[y].fixed_only).map((y) => y + "/"), ...written];
  writeFileSync("sitemap.xml",
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${R.SITE}${u}</loc></url>\n`).join("") + "</urlset>\n");
}
console.log(written.length, "pages written for", today);
