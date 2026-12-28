// Malayalam and English search over holidays, dates, Malayalam months and stars.
// No DOM here, so it can be tested in Node.
import { FIRST, LAST, shift, starMl, starNames, mlMonthEn } from "./core.js";

// Old-style chillu sequences typed by some keyboards.
const chillu = { "ണ്\u200d": "ൺ", "ന്\u200d": "ൻ", "ര്\u200d": "ർ", "ല്\u200d": "ൽ", "ള്\u200d": "ൾ", "ക്\u200d": "ൿ" };

/** Fold spelling differences so "Tiruvonam", "thiruvonam" and "ഓണം" style input still match. */
export function fold(text) {
  return String(text)
    .normalize("NFC")
    .replace(/[ണനരലളക]്\u200d/g, (m) => chillu[m])
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "")
    .replace(/th/g, "t")
    .replace(/dh/g, "d")
    .replace(/sh/g, "s")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/([a-z])\1+/g, "$1");
}

// Extra words people type, keyed by a part of the official English name.
const aliases = {
  Thiruvonam: "onam ഓണം തിരുവോണം",
  Onam: "onam ഓണം",
  "Id-ul-Fitr": "eid ramzan ramadan cheriya perunnal ഈദ് പെരുന്നാൾ ചെറിയ പെരുന്നാൾ റമദാൻ",
  Bakrid: "eid bakrid valiya perunnal ഈദ് ബക്രീദ് വലിയ പെരുന്നാൾ",
  "Milad-i-Sherif": "nabidinam milad നബിദിനം",
  Deepavali: "diwali",
  Christmas: "xmas",
  Sivarathri: "shivratri",
  Sreekrishna: "janmashtami ashtami rohini",
  Mahanavami: "pooja navami dussehra പൂജ",
  Vijayadasami: "vidyarambham dussehra വിദ്യാരംഭം",
  Muharram: "ashura",
  "Republic Day": "january 26",
  "Independence Day": "august 15",
  "Gandhi Jayanthi": "october 2",
};

const enMonths = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

function monthIndex(word, P) {
  const w = word.toLowerCase();
  const en = w.length >= 3 ? enMonths.findIndex((m) => m.startsWith(w)) : -1;
  return en >= 0 ? en : P.monthMl.findIndex((m) => fold(m) === fold(word));
}

/** "15 May", "may 15", "15/5/2027", "മേയ് 15" → ISO date inside the calendar, or null. */
export function parseDate(query, P) {
  const parts = query.trim().split(/[\s/.,-]+/).filter(Boolean);
  if (parts.length < 2 || parts.length > 3) return null;
  let [a, b, c] = parts;
  if (!/^\d+$/.test(a)) [a, b] = [b, a];
  const day = Number(a.replace(/(st|nd|rd|th)$/, ""));
  const month = /^\d+$/.test(b) ? Number(b) - 1 : monthIndex(b, P);
  if (!(day >= 1 && day <= 31) || !(month >= 0 && month <= 11)) return null;
  if (c && !/^\d{4}$/.test(c)) return null;
  const years = c ? [Number(c)] : [2026, 2027, 2028];
  const found = years
    .map((y) => `${y}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`)
    .filter((iso) => P.inRange(iso) && P.dom(iso) === day && P.mon(iso) === month);
  return found.find((iso) => iso >= P.today) || found[0] || null;
}

function* days(from) {
  for (let d = from < FIRST ? FIRST : from; d <= LAST; d = shift(d, 1)) yield d;
}

/** Upcoming days first; past ones only if nothing is ahead. */
const soonest = (list, today, limit) => {
  const ahead = list.filter((r) => r.iso >= today);
  return (ahead.length ? ahead : list).slice(0, limit);
};

/** Returns [{ iso, en, ml, kind }] for a query in either language. */
export function search(P, data, query) {
  const q = fold(query);
  if (!q) return [];
  const out = [];
  const typed = parseDate(query, P);
  if (typed) out.push({ iso: typed, kind: "date", en: P.long(typed, "en"), ml: P.long(typed, "ml") });

  // Holidays and bank-only holidays.
  const named = [...data.holidays.map((h) => ({ ...h, kind: "holiday" }))];
  for (const b of data.bankList) if (!named.some((h) => h.date === b.date)) named.push({ ...b, kind: "bank" });
  const matches = named.filter((h) => {
    const extra = Object.entries(aliases).filter(([k]) => h.en.includes(k)).map(([, v]) => v);
    return [h.en, h.ml, ...extra.flatMap((v) => [v, ...v.split(" ")])].some((t) => t && fold(t).includes(q));
  });
  matches.sort((a, b) => a.date.localeCompare(b.date));
  // Onam and Eid come in groups: keep every match, upcoming ones first.
  out.push(...soonest(matches.map((h) => ({ iso: h.date, en: h.en, ml: h.ml || h.en, kind: h.kind })), P.today, 12));

  if (q.length < 3) return out;

  // Malayalam month, optionally with a day: "ചിങ്ങം 1", "chingam".
  const m = query.trim().match(/^([^\d]+?)\s*(\d{1,2})?$/);
  if (m) {
    const name = Object.entries(mlMonthEn).find(([ml, en]) => fold(ml) === fold(m[1]) || fold(en) === fold(m[1]));
    if (name) {
      const [ml, en] = name, want = Number(m[2] || 1);
      const hits = [];
      for (const iso of days(FIRST)) {
        const d = P.alt(iso, "malayalam", "ml");
        if (d.month === ml && d.day === want) hits.push({ iso, en: `${en} ${want}`, ml: `${ml} ${want}`, kind: "month" });
      }
      out.push(...soonest(hits, P.today, 2));
    }
  }

  // Birth stars: the next few days each one falls on.
  const star = starMl.findIndex((ml, i) => fold(ml) === q || fold(starNames[i]) === q);
  if (star >= 0) {
    const hits = [];
    for (const iso of days(P.today)) {
      if (P.day(iso).star === starMl[star]) hits.push({ iso, en: `${starNames[star]} star`, ml: `${starMl[star]} നാൾ`, kind: "star" });
      if (hits.length === 4) break;
    }
    out.push(...hits);
  }
  return out;
}
