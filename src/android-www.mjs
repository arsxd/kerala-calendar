// Copy only what the Android app needs into www/.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

rmSync("www", { recursive: true, force: true });
mkdirSync("www/assets", { recursive: true });
for (const f of readdirSync("assets")) if (/^(app\.(js|css)|.*\.woff2|(apple|google|office|outlook)\.svg|third-party-notices\.txt|app\.js\.LEGAL\.txt)$/.test(f)) cpSync("assets/" + f, "www/assets/" + f);
for (const f of ["index.html", "icon.svg", "2027/calendar.json", "2027/bank.json", "2028/calendar.json", "data/hijri.json", "data/extra-holidays.json"]) cpSync(f, "www/" + f, { recursive: true });
// No visitor counter in the app: it is for the website.
writeFileSync("www/index.html", readFileSync("www/index.html", "utf8").replace(/\s*<script data-goatcounter[^>]*><\/script>/, ""));
