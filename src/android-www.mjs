// Copy only what the Android app needs into www/.
import { cpSync, mkdirSync, readdirSync, rmSync } from "node:fs";

rmSync("www", { recursive: true, force: true });
mkdirSync("www/assets", { recursive: true });
for (const f of readdirSync("assets")) if (/^(app\.(js|css)|.*\.woff2|(apple|google|office|outlook)\.svg|third-party-notices\.txt|app\.js\.LEGAL\.txt)$/.test(f)) cpSync("assets/" + f, "www/assets/" + f);
for (const f of ["index.html", "icon.svg", "2027/calendar.json", "2027/bank.json", "2028/calendar.json", "data/hijri.json", "data/extra-holidays.json"]) cpSync(f, "www/" + f, { recursive: true });
