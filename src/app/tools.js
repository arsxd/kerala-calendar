// The tools as screens inside the app. No DOM here, so the search pages and tests can reuse the sums.
import { mlMonthEn, shift, starMl, starNames } from "./core.js";
import { starAt } from "../almanac.mjs";

export const TOOLS = ["long", "bank", "convert", "star", "prayer"];
export const CONVERT_FIRST = "2026-01-01";
export const CONVERT_LAST = "2027-12-31";

const L = {
  ml: {
    title: { long: "നീണ്ട അവധികൾ", bank: "ബാങ്ക് അവധികൾ", convert: "തീയതി കൺവെർട്ടർ", star: "ജന്മനക്ഷത്രം", prayer: "നമസ്കാര സമയം" },
    back: "തിരികെ", days: "ദിവസം", leave: "ലീവ്", noLeave: "ലീവ് വേണ്ട",
    longNote: "ഞായറും രണ്ടാം ശനിയും പൊതു അവധികളും ചേർത്ത്, സർക്കാർ ഓഫീസുകൾക്ക്. ഓഫീസിൽ ചോദിച്ച് ഉറപ്പാക്കുക.",
    bankNote: "ഇതിന് പുറമേ എല്ലാ ഞായറും രണ്ടാമത്തെയും നാലാമത്തെയും ശനിയും ബാങ്ക് അവധിയാണ്.", officeOpen: "ഓഫീസ് തുറക്കും", bankAdd: "ബാങ്ക് അവധികൾ ഫോൺ കലണ്ടറിൽ ചേർക്കുക",
    english: "ഇംഗ്ലീഷ് തീയതി", toEnglish: "മലയാളം തീയതിയിൽ നിന്ന്", month: "മാസം", day: "തീയതി",
    pick: "2026-ലെയോ 2027-ലെയോ തീയതി തിരഞ്ഞെടുക്കുക.", noSuch: "2026, 2027 വർഷങ്ങളിൽ ആ മാസത്തിൽ ഈ തീയതി ഇല്ല.",
    dob: "ജനനത്തീയതി", tob: "ജനനസമയം, ഇന്ത്യൻ സമയം (അറിയുമെങ്കിൽ)", enter: "ജനനത്തീയതി നൽകുക.",
    edge: "നക്ഷത്രം മാറുന്ന സമയത്തോട് അടുത്താണ്. ജനനസമയം ഉറപ്പാക്കുക.", changed: "അന്ന് നക്ഷത്രം മാറി. ജനനസമയം ചേർക്കുക.",
    starNote: "ചന്ദ്രന്റെ സ്ഥാനത്തിൽ നിന്ന് കണക്കാക്കുന്നത് (ഏകദേശ ലാഹിരി അയനാംശം). നിങ്ങളുടെ ജനനത്തീയതി ഫോണിൽ നിന്ന് പുറത്തുപോകില്ല.",
    method: "കറാച്ചി രീതി (സുബ്ഹിനും ഇശാക്കും 18°), ശാഫിഈ അസ്ർ. പള്ളിയിലെ സമയവുമായി ഏതാനും മിനിറ്റ് വ്യത്യാസം വരാം.",
    date: "തീയതി", prevM: "മുൻ മാസം", nextM: "അടുത്ത മാസം",
  },
  en: {
    title: { long: "Long weekends", bank: "Bank holidays", convert: "Date converter", star: "Birth star finder", prayer: "Prayer times" },
    back: "Back", days: "days", leave: "Leave", noLeave: "No leave needed",
    longNote: "Counts Sundays, second Saturdays and public holidays, as for government offices. Check with your office.",
    bankNote: "Banks also close every Sunday and on the second and fourth Saturdays.", officeOpen: "Offices open", bankAdd: "Add bank holidays to your phone calendar",
    english: "English date", toEnglish: "From a Malayalam date", month: "Month", day: "Day",
    pick: "Pick a date in 2026 or 2027.", noSuch: "That month does not have this day in 2026 or 2027.",
    dob: "Date of birth", tob: "Time of birth, Indian time (if known)", enter: "Enter a date of birth.",
    edge: "This is close to a change of star, so confirm the birth time.", changed: "The star changed that day. Add the birth time.",
    starNote: "Calculated from the Moon's position (approximate Lahiri ayanamsa). Your date of birth stays on your device.",
    method: "Karachi method (18° Fajr and Isha) with Shafi Asr. Your mosque's timetable may differ by a few minutes.",
    date: "Date", prevM: "Previous month", nextM: "Next month",
  },
};

/** Days in 2026 and 2027 that fall on this Malayalam month and day. */
export function fromMalayalam(P, month, day) {
  const hits = [];
  for (let d = CONVERT_FIRST; d <= CONVERT_LAST; d = shift(d, 1)) {
    const m = P.alt(d, "malayalam", "ml");
    if (m.month === month && m.day === day) hits.push({ iso: d, year: m.year });
  }
  return hits;
}

/** Star indexes for a birth date: one when certain, two when it changed that day and the time is unknown. */
export function birthStar(dob, tob) {
  const at = (time) => starAt(new Date(`${dob}T${time}:00+05:30`));
  if (tob) {
    const s = at(tob);
    return { stars: [s.index], edge: s.edge };
  }
  const first = at("00:00").index, last = at("23:59").index;
  return { stars: first === last ? [first] : [first, last], edge: false };
}

const card = (head, ...lines) => `<div class="answer-card"><strong>${head}</strong>${lines.map((l) => `<span>${l}</span>`).join("")}</div>`;
const inConvert = (iso) => iso >= CONVERT_FIRST && iso <= CONVERT_LAST;

function malayalamResult(P, S) {
  const iso = S.conv.greg;
  if (!inConvert(iso)) return `<p class="none">${L[S.lang].pick}</p>`;
  const m = P.alt(iso, "malayalam", S.lang), star = P.day(iso).star;
  return card(`${m.month} ${m.day}, ${m.year}`, `${P.long(iso, S.lang)} · ${P.star(star, S.lang)}`);
}

function englishResult(P, S) {
  const hits = fromMalayalam(P, S.conv.month, Number(S.conv.day));
  if (!hits.length) return `<p class="none">${L[S.lang].noSuch}</p>`;
  return hits.map(({ iso, year }) => {
    const inside = `<strong>${P.long(iso, S.lang)}</strong><span>${S.lang === "ml" ? S.conv.month : mlMonthEn[S.conv.month]} ${S.conv.day}, ${year}</span>`;
    // Only days the calendar covers can be opened.
    return P.inRange(iso) ? `<button type="button" class="answer-card" data-goto="${iso}">${inside}</button>` : `<div class="answer-card">${inside}</div>`;
  }).join("");
}

function starResult(P, S) {
  const t = L[S.lang], { dob, tob } = S.birth;
  if (!dob || dob < "1900-01-01" || dob > "2030-12-31") return `<p class="none">${t.enter}</p>`;
  const { stars, edge } = birthStar(dob, tob);
  const names = stars.map((i) => (S.lang === "ml" ? starMl : starNames)[i]).join(" / ");
  const note = stars.length > 1 ? t.changed : edge ? t.edge : "";
  return card(names, stars.map((i) => (S.lang === "ml" ? starNames : starMl)[i]).join(" / "), ...(note ? [note] : []));
}

/** Result blocks that are redrawn while the visitor types, by element id. */
export const toolResults = (P, S) => (S.tool === "star" ? { "star-result": starResult(P, S) } : { "ml-result": malayalamResult(P, S), "greg-result": englishResult(P, S) });

const screens = {
  long(P, S) {
    const t = L[S.lang];
    return `<p class="sub">${t.longNote}</p>${P.longBreaks(2027, 20).map((b) => {
      const names = [];
      for (let d = b.from; d <= b.to; d = shift(d, 1)) if (P.hol(d)) names.push(P.esc(P.holName(P.hol(d), S.lang)));
      const leave = b.leave.length ? `${t.leave}: ${b.leave.map((d) => `${(S.lang === "ml" ? P.weekMl : P.weekEn)[P.wd(d)]} ${P.short(d, S.lang)}`).join(", ")}` : t.noLeave;
      return `<button class="tip" data-goto="${b.from}"><b>${P.short(b.from, S.lang)} – ${P.short(b.to, S.lang)}</b><span class="d">${b.days}<small>${t.days}</small></span><span>${leave}<br>${names.join(", ")}</span></button>`;
    }).join("")}`;
  },
  bank(P, S, { bankList }) {
    const t = L[S.lang];
    let month = -1, out = `<p class="sub">${t.bankNote}</p><button class="cta" data-subscribe="bank"><b>${t.bankAdd}</b>${P.icon("right", 26)}</button>`;
    for (const h of bankList.filter((b) => b.date.startsWith("2027"))) {
      if (P.mon(h.date) !== month) {
        month = P.mon(h.date);
        out += `<h2 class="${S.lang === "ml" ? "ml" : ""}">${(S.lang === "ml" ? P.monthMl : P.monthEn)[month]}</h2>`;
      }
      out += `<button class="row ${h.date < P.today ? "past" : ""}" data-goto="${h.date}"><time>${String(P.dom(h.date)).padStart(2, "0")}</time><span class="w">${P.wShort(P.wd(h.date), S.lang)}</span>
        <span class="n">${P.esc(P.holName(h, S.lang))} ${P.officeClosed(h.date) ? "" : `<em class="tag">${t.officeOpen}</em>`}</span></button>`;
    }
    return `<div class="list">${out}</div>`;
  },
  convert(P, S) {
    const t = L[S.lang], r = toolResults(P, S);
    return `<form class="fields" data-form="convert">
      <label>${t.english}<input type="date" name="greg" min="${CONVERT_FIRST}" max="${CONVERT_LAST}" value="${P.esc(S.conv.greg)}"></label>
      <div id="ml-result" aria-live="polite">${r["ml-result"]}</div>
      <h3>${t.toEnglish}</h3>
      <div class="pair"><label>${t.month}<select name="month">${Object.entries(mlMonthEn).map(([ml, en]) => `<option value="${ml}" ${ml === S.conv.month ? "selected" : ""}>${S.lang === "ml" ? ml : en}</option>`).join("")}</select></label>
      <label>${t.day}<input type="number" name="day" min="1" max="32" inputmode="numeric" value="${P.esc(String(S.conv.day))}"></label></div>
      <div id="greg-result" aria-live="polite">${r["greg-result"]}</div>
    </form>`;
  },
  star(P, S) {
    const t = L[S.lang];
    return `<form class="fields" data-form="star">
      <label>${t.dob}<input type="date" name="dob" min="1900-01-01" max="2030-12-31" value="${P.esc(S.birth.dob)}"></label>
      <label>${t.tob}<input type="time" name="tob" value="${P.esc(S.birth.tob)}"></label>
      <div id="star-result" aria-live="polite">${toolResults(P, S)["star-result"]}</div>
    </form><p class="foot">${t.starNote}</p>`;
  },
  prayer(P, S, { prayers, today }) {
    const t = L[S.lang], [y, m] = S.pm;
    const days = P.weeks(y, m).filter((d) => d && P.inRange(d));
    const names = Object.keys(P.prayerMl);
    const move = (n, label, icon, off) => `<button class="nav" data-pmonth="${n}" aria-label="${label}" ${off ? "disabled" : ""}>${P.icon(icon, 26)}</button>`;
    return `${prayers(today, P.day(today), true)}
      <div class="mhead">${move(-1, t.prevM, "left", y === 2026 && m === 11)}<h3 class="mt">${(S.lang === "ml" ? P.monthMl : P.monthEn)[m]} <span class="y">${y}</span></h3>${move(1, t.nextM, "right", y === 2028 && m === 11)}</div>
      <table class="times"><thead><tr><th scope="col">${t.date}</th>${names.map((n) => `<th scope="col">${S.lang === "ml" ? P.prayerMl[n] : n}</th>`).join("")}</tr></thead>
      <tbody>${days.map((d) => `<tr class="${d === P.today ? "now" : ""}"><th scope="row">${P.dom(d)}</th>${names.map((n) => `<td>${P.day(d).prayer[n].replace(/ [AP]M/, "")}</td>`).join("")}</tr>`).join("")}</tbody></table>
      <p class="foot">${t.method}</p>`;
  },
};

/** A whole tool screen: title bar with a back button, then the tool. */
export function toolScreen(P, S, extra) {
  const t = L[S.lang];
  return `<section class="tool">
    <div class="toolbar"><button data-back aria-label="${t.back}">${P.icon("left", 26)}</button><h2>${t.title[S.tool]}</h2></div>
    ${screens[S.tool](P, S, extra)}
  </section>`;
}
