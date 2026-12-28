// HTML for the search pages. Pure functions, used at build time and in the browser.
import { shift, towns, mlMonthEn, starMl, starNames } from "../app/core.js";

export const SITE = "https://arsxd.github.io/kerala-calendar/";
export const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
export const MONTH_SLUGS = "january february march april may june july august september october november december".split(" ");

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const dayLabel = (P, iso) => `${P.weekEn[P.wd(iso)].slice(0, 3)}, ${P.dom(iso)} ${P.monthEn[P.mon(iso)]} ${P.year(iso)}`;
const malayalamDate = (P, iso) => {
  const m = P.alt(iso, "malayalam", "ml");
  return `${m.month} ${m.day}, ${m.year}`;
};
const both = (h) => (h.ml && h.ml !== h.en ? `${esc(h.en)} <span lang="ml">${esc(h.ml)}</span>` : esc(h.en));
const table = (head, rows) =>
  `<div class="scroll"><table><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
const row = (cells, attrs = "") => `<tr${attrs}>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`;
const status = (closed) => (closed ? '<strong class="shut">Closed</strong>' : '<strong class="open">Open</strong>');
/** The day view in the app, from a page `depth` folders below the site root. */
const appDay = (root, iso) => `${root}?date=${iso}`;

export function dayBody(P, iso, { root, label }) {
  const d = P.day(iso), h = P.hol(iso), next = P.nextHoliday(iso);
  const answer = `${label} is <strong>${dayLabel(P, iso)}</strong>, <span lang="ml">${malayalamDate(P, iso)}</span>. ` +
    `Government offices are ${P.officeClosed(iso) ? "closed" : "open"} and banks are ${P.bankClosed(iso) ? "closed" : "open"}` +
    `${P.closedReason(iso, "en") ? ` (${esc(P.closedReason(iso, "en"))})` : ""}.`;
  return `<h1>${label} in Kerala: ${P.dom(iso)} ${P.monthEn[P.mon(iso)]} ${P.year(iso)}</h1>
<p class="answer">${answer}</p>
<p lang="ml" class="ml">${P.weekMl[P.wd(iso)]} · ${malayalamDate(P, iso)}${h ? ` · ${esc(h.ml || h.en)}` : ""}</p>
${table(["", ""], [
    row(["Government offices", status(P.officeClosed(iso))]),
    row(["Banks", status(P.bankClosed(iso))]),
    row(["Malayalam date", `<span lang="ml">${malayalamDate(P, iso)}</span>`]),
    row(["Star (നക്ഷത്രം)", `<span lang="ml">${d.star}</span> (${P.star(d.star, "en")})`]),
    row(["Sunrise", d.sunrise]),
    row(["Sunset", d.sunset]),
    ...Object.entries(d.prayer).map(([k, v]) => row([`${k} (<span lang="ml">${P.prayerMl[k]}</span>)`, v])),
  ])}
<p class="note">Times are calculated for Thiruvananthapuram. <a href="${root}prayer-times/kozhikode/">Other towns</a></p>
${next ? `<p>Next holiday: <a href="${appDay(root, next.date)}">${both(next)}</a>, ${dayLabel(P, next.date)} (in ${P.daysUntil(iso, next.date)} days).</p>` : ""}
<p><a class="button" href="${appDay(root, iso)}">Open this day in the calendar</a></p>`;
}

export function monthBody(P, y, m, { root, bankList }) {
  const name = P.monthEn[m], cells = P.weeks(y, m), days = cells.filter(Boolean);
  const holidays = days.filter((d) => P.hol(d));
  const banks = bankList.filter((b) => days.includes(b.date));
  const first = P.alt(days[0], "malayalam", "en"), last = P.alt(days.at(-1), "malayalam", "en");
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(`<tr>${cells.slice(i, i + 7).map((iso) => {
      if (!iso) return "<td></td>";
      const a = P.day(iso);
      return `<td class="${P.officeClosed(iso) ? "off" : ""}"><a href="${appDay(root, iso)}"><b>${P.dom(iso)}</b><span lang="ml">${a.mlDay === 1 ? a.mlMonth : a.mlDay}</span><small lang="ml">${a.star}</small></a></td>`;
    }).join("")}</tr>`);
  }
  return `<h1>Kerala calendar ${name} ${y}</h1>
<p class="answer">${name} ${y} has <strong>${holidays.length} public holiday${holidays.length === 1 ? "" : "s"}</strong> in Kerala and covers the Malayalam months ${first.month} and ${last.month} ${last.year}.</p>
<p lang="ml" class="ml">${P.monthMl[m]} ${y} മലയാളം കലണ്ടർ</p>
<div class="scroll"><table class="month"><thead><tr>${P.weekEn.map((w) => `<th scope="col">${w.slice(0, 3)}</th>`).join("")}</tr></thead><tbody>${weeks.join("")}</tbody></table></div>
<p class="note">Red: government offices closed. Each day shows the Malayalam date and star.</p>
<h2>Holidays in ${name} ${y}</h2>
${holidays.length ? table(["Date", "Holiday"], holidays.map((d) => row([dayLabel(P, d), both(P.hol(d))]))) : "<p>No named public holidays this month. Sundays and the second Saturday are closed.</p>"}
<h2>Bank holidays in ${name} ${y}</h2>
<p>Banks close on every Sunday and on the second and fourth Saturdays${banks.length ? ", and on:" : "."}</p>
${banks.length ? table(["Date", "Occasion"], banks.map((b) => row([dayLabel(P, b.date), both(b)]))) : ""}
<nav class="pager">${m > 0 ? `<a href="../${MONTH_SLUGS[m - 1]}/">← ${P.monthEn[m - 1]}</a>` : "<span></span>"}${m < 11 ? `<a href="../${MONTH_SLUGS[m + 1]}/">${P.monthEn[m + 1]} →</a>` : ""}</nav>`;
}

export function bankBody(P, { bankList }) {
  const weekday = bankList.filter((b) => P.wd(b.date) !== 0).length;
  return `<h1>Kerala bank holidays 2027</h1>
<p class="answer">Kerala banks have <strong>${bankList.length} listed holidays</strong> in 2027 (${weekday} on a day other than Sunday). They also close every Sunday and on the second and fourth Saturdays.</p>
<p lang="ml" class="ml">2027 കേരളത്തിലെ ബാങ്ക് അവധി ദിവസങ്ങൾ</p>
${table(["Date", "Occasion", "Government offices"], bankList.map((b) => row([dayLabel(P, b.date), both(b), status(P.officeClosed(b.date))])))}
<p class="note">Source: the Government of Kerala Diary 2027 list under the Negotiable Instruments Act. Check local branch notices.</p>
<p><a class="button" href="../../?subscribe=1&amp;type=bank">Add bank holidays to your calendar</a></p>`;
}

export function weekendBody(P, { root }) {
  const breaks = P.longBreaks(2027, 20);
  const free = breaks.filter((b) => !b.leave.length);
  const names = (b) => {
    const out = [];
    for (let d = b.from; d <= b.to; d = shift(d, 1)) if (P.hol(d)) out.push(P.hol(d).en);
    return out.join(", ");
  };
  const range = (b) => `${dayLabel(P, b.from)} to ${dayLabel(P, b.to)}`;
  return `<h1>Long weekends in Kerala 2027</h1>
<p class="answer">${free.length ? `The longest break without taking leave is <strong>${Math.max(...free.map((b) => b.days))} days</strong>: ${range(free.reduce((a, b) => (b.days > a.days ? b : a)))}.` : "Every long break in 2027 needs at least one day of leave."}</p>
<p lang="ml" class="ml">2027-ലെ നീണ്ട അവധികൾ</p>
${table(["Break", "Days", "Leave to take", "Holidays"], breaks.map((b) => row([
    `<a href="${appDay(root, b.from)}">${range(b)}</a>`, b.days,
    b.leave.length ? b.leave.map((d) => dayLabel(P, d)).join("<br>") : "None", esc(names(b)),
  ])))}
<p class="note">Counts Sundays, second Saturdays and public holidays, as for Kerala government offices. Your employer's days off may differ.</p>`;
}

const FESTIVALS = {
  onam: { title: "Onam", ml: "ഓണം", match: /Onam|Thiruvonam/, headline: /Thiruvonam/ },
  vishu: { title: "Vishu", ml: "വിഷു", match: /^Vishu$/ },
  eid: { title: "Eid", ml: "പെരുന്നാൾ", match: /Id-ul/, moon: true },
  deepavali: { title: "Deepavali", ml: "ദീപാവലി", match: /Deepavali/ },
  christmas: { title: "Christmas", ml: "ക്രിസ്മസ്", match: /Christmas/ },
};
export const festivals = Object.keys(FESTIVALS);

export function festivalBody(P, key, { root }) {
  const f = FESTIVALS[key];
  const days = P.holidays.filter((h) => h.date.startsWith("2027") && f.match.test(h.en));
  const main = days.find((h) => (f.headline || f.match).test(h.en));
  let extra = "";
  if (key === "onam") {
    // Atham, the first day of the Onam season: the Atham star in Chingam before Thiruvonam.
    let atham = shift(main.date, -12);
    while (atham < main.date && P.day(atham).star !== "അത്തം") atham = shift(atham, 1);
    extra = `<p>The Onam season starts with <strong>Atham</strong> on ${dayLabel(P, atham)}. Atham is calculated from the star and is not a government holiday.</p>`;
  }
  const answer = days.length === 1
    ? `${f.title} 2027 is on <strong>${dayLabel(P, main.date)}</strong>.`
    : key === "onam" ? `Thiruvonam 2027 is on <strong>${dayLabel(P, main.date)}</strong>.`
      : days.map((h) => `<strong>${esc(h.en)}</strong> is on ${dayLabel(P, h.date)}`).join(". ") + ".";
  return `<h1>${f.title} 2027 date in Kerala</h1>
<p class="answer">${answer}</p>
<p lang="ml" class="ml">${f.ml} 2027: ${days.map((h) => `${esc(h.ml)} ${P.dom(h.date)} ${P.monthMl[P.mon(h.date)]}`).join(", ")}</p>
${table(["Holiday", "Date", "Malayalam date", "Banks"], days.map((h) => row([
    `<a href="${appDay(root, h.date)}">${both(h)}</a>`, dayLabel(P, h.date), `<span lang="ml">${malayalamDate(P, h.date)}</span>`, status(P.bankClosed(h.date)),
  ])))}
${extra}
${f.moon ? '<p class="note">These dates depend on moon sighting and can move by a day.</p>' : ""}
<p><a class="button" href="${root}?subscribe=1">Add Kerala holidays to your calendar</a></p>`;
}

export function prayerBody(P, town) {
  const rows = [];
  for (let d = "2026-12-01"; d <= "2027-12-31"; d = shift(d, 1)) {
    const p = P.day(d).prayer;
    rows.push(row([`${P.dom(d)} ${P.monthEn[P.mon(d)].slice(0, 3)} ${P.year(d)}`, ...Object.values(p).map((v) => v.replace(/ [AP]M/, ""))], ` data-day="${d}"`));
  }
  return `<h1>Prayer times in ${town}, 2027</h1>
<p class="answer">Daily Fajr, Dhuhr, Asr, Maghrib and Isha times for <strong>${town}</strong>, December 2026 to December 2027.</p>
<p lang="ml" class="ml">${P.town("ml", town)} നമസ്കാര സമയം 2027</p>
<p class="note">Calculated with the Karachi method (18° Fajr and Isha) and the Shafi Asr time, for the town centre, in Indian Standard Time. Your mosque's timetable may differ by a few minutes.</p>
<nav class="towns">${Object.keys(towns).map((t) => (t === town ? `<strong>${t}</strong>` : `<a href="../${slug(t)}/">${t}</a>`)).join(" ")}</nav>
<div id="today-row"></div>
${table(["Date", "Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"], rows)}`;
}

export function converterBody() {
  return `<h1>Malayalam date converter</h1>
<p class="answer">Convert between English dates and Malayalam (Kollavarsham) dates for 2026 and 2027.</p>
<p lang="ml" class="ml">ഇംഗ്ലീഷ് തീയതി ↔ മലയാളം തീയതി</p>
<form id="to-ml"><label>English date <input type="date" id="greg" min="2026-01-01" max="2027-12-31" required></label></form>
<p class="result" id="ml-result" aria-live="polite">Pick a date to see the Malayalam date and star.</p>
<h2>Malayalam date to English date</h2>
<form id="from-ml">
<label>Month <select id="mlm">${Object.entries(mlMonthEn).map(([ml, en]) => `<option value="${ml}">${ml} (${en})</option>`).join("")}</select></label>
<label>Day <input type="number" id="mld" min="1" max="32" value="1" inputmode="numeric" required></label>
</form>
<p class="result" id="greg-result" aria-live="polite"></p>
<noscript><p>The converter needs JavaScript. The <a href="../2027/january/">month pages</a> show every Malayalam date.</p></noscript>
<p class="note">Years other than 2026 and 2027 are not offered, because their dates have not been checked. The dates for December 2026 match the Kerala government calendar.</p>`;
}

export function finderBody() {
  return `<h1>Birth star (നക്ഷത്രം) finder</h1>
<p class="answer">Find the Malayalam birth star from a date of birth. Many families celebrate birthdays by this star.</p>
<p lang="ml" class="ml">ജനനത്തീയതിയിൽ നിന്ന് ജന്മനക്ഷത്രം കണ്ടെത്തുക</p>
<form id="finder">
<label>Date of birth <input type="date" id="dob" min="1900-01-01" max="2030-12-31" required></label>
<label>Time of birth, Indian time (if known) <input type="time" id="tob"></label>
</form>
<p class="result" id="star-result" aria-live="polite">Enter a date of birth.</p>
<noscript><p>The finder needs JavaScript.</p></noscript>
<p class="note">Calculated from the Moon's position (approximate Lahiri ayanamsa). The star can change during a day, so add the birth time if you know it. Your date of birth stays on your device.</p>
<p>The 27 stars: <span lang="ml">${starMl.join(", ")}</span> (${starNames.join(", ")}).</p>`;
}
