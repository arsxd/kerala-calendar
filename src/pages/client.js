// Interactive parts of the search pages.
import { createCalendar, fromPublished, shift, starMl, starNames, mlMonthEn } from "../app/core.js";
import { birthStar, fromMalayalam } from "../app/tools.js";
import { dayBody } from "./render.js";

const body = document.body;
const root = body.dataset.root;
const $ = (id) => document.getElementById(id);

async function calendar() {
  const [cal, bank, hijri, extra, next] = await Promise.all(
    ["2027/calendar.json", "2027/bank.json", "data/hijri.json", "data/extra-holidays.json", "2028/calendar.json"]
      .map(async (f) => (await fetch(root + f)).json()),
  );
  return createCalendar(fromPublished({ calendar: cal, bank, hijri, extra, next }));
}

// The page is rebuilt daily. If that has not happened yet, redraw it here.
async function today() {
  const offset = Number(body.dataset.offset);
  const P = await calendar();
  const iso = shift(P.today, offset);
  if (iso !== body.dataset.date && P.inRange(iso)) document.querySelector("main").innerHTML = dayBody(P, iso, { root, label: offset ? "Tomorrow" : "Today" });
}

function prayerRow() {
  const now = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  const row = document.querySelector(`tr[data-day="${now}"]`);
  if (!row) return;
  row.classList.add("now");
  const [, ...times] = [...row.cells].map((c) => c.textContent);
  $("today-row").innerHTML = `<p class="result">Today: Fajr ${times[0]} · Dhuhr ${times[1]} · Asr ${times[2]} · Maghrib ${times[3]} · Isha ${times[4]}</p>`;
}

async function converter() {
  const P = await calendar();
  const label = (iso) => `${P.weekEn[P.wd(iso)]}, ${P.dom(iso)} ${P.monthEn[P.mon(iso)]} ${P.year(iso)}`;
  const toMl = () => {
    const iso = $("greg").value;
    if (!iso || iso < "2026-01-01" || iso > "2027-12-31") return void ($("ml-result").textContent = "Pick a date in 2026 or 2027.");
    const m = P.alt(iso, "malayalam", "ml");
    const star = P.day(iso).star;
    $("ml-result").textContent = `${m.month} ${m.day}, ${m.year} (${mlMonthEn[m.month]}) · ${star} (${P.star(star, "en")})`;
  };
  const fromMl = () => {
    const hits = fromMalayalam(P, $("mlm").value, Number($("mld").value)).map((h) => `${label(h.iso)} (${h.year})`);
    $("greg-result").textContent = hits.length ? hits.join(" · ") : "That month does not have this day in 2026 or 2027.";
  };
  $("greg").value = P.today >= "2026-01-01" && P.today <= "2027-12-31" ? P.today : "2027-01-01";
  $("to-ml").oninput = toMl;
  $("from-ml").oninput = fromMl;
  $("to-ml").onsubmit = $("from-ml").onsubmit = (e) => e.preventDefault();
  toMl();
  fromMl();
}

function finder() {
  const name = (i) => `${starMl[i]} (${starNames[i]})`;
  const show = () => {
    const dob = $("dob").value, tob = $("tob").value, out = $("star-result");
    if (!dob || !$("dob").validity.valid) return void (out.textContent = "Enter a date of birth.");
    const { stars, edge } = birthStar(dob, tob);
    if (tob) out.textContent = `Birth star: ${name(stars[0])}${edge ? ". This is close to a change of star, so confirm the birth time." : ""}`;
    else out.textContent = stars.length === 1 ? `Birth star: ${name(stars[0])}` : `The star changed that day: ${name(stars[0])} then ${name(stars[1])}. Add the birth time.`;
  };
  $("finder").oninput = show;
  $("finder").onsubmit = (e) => e.preventDefault();
}

({ today, prayer: prayerRow, converter, finder })[body.dataset.page]?.();
