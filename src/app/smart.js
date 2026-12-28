// Answers date questions in English, Malayalam or Manglish. Rules only: no server, works offline.
// ask() returns { answer, results }. All text is produced in both languages as { en, ml }.
import { FIRST, LAST, shift, towns } from "./core.js";
import { fold, parseDate, search } from "./search.js";

const both = (en, ml) => ({ en, ml });
const rx = (s) => new RegExp(s, "giu");
// English words need boundaries; Malayalam words carry suffixes, so they match as fragments.
const words = (en, ml = "") => rx(`(?<![\\p{L}])(?:${en})(?![\\p{L}])${ml ? "|" + ml : ""}`);

const DAY_WORDS = [
  [2, words("day after tomorrow|mattannal", "മറ്റന്നാൾ\\S*")],
  [-1, words("yesterday|innale", "ഇന്നല\\S*")],
  [1, words("tomorrow|tmrw|tmw|naale|nale", "നാള[െത]\\S*")],
  [0, words("today|tonight|now|innu|inn", "ഇന്ന\\S*")],
];
const TOPICS = {
  bank: words("banks?", "ബാങ്ക\\S*"),
  office: words("offices?|government|govt", "ഓഫീസ\\S*|സർക്കാർ"),
  holiday: words("holidays?|leave|off|closed|close|open|working( day)?|avadhi|school", "അവധി\\S*|തുറക്ക\\S*|പ്രവൃത്തി\\S*"),
  star: words("star|nakshatra[mn]?|naal|nal", "നക്ഷത്ര\\S*|നാൾ"),
  rahu: words("rahu( ?kala?a?m)?", "രാഹു\\S*"),
  sun: words("sun ?rise|sun ?set", "ഉദയ\\S*|അസ്തമ\\S*"),
  prayer: words("prayers?|namaz|nama[sz]kar\\S*|niskar\\S*|salah|azan|bank ?vili|fajr|subh|subahi|dhuhr|zuhr|asr|maghrib|isha", "നമസ്കാര\\S*|നിസ്കാര\\S*|ബാങ്ക് ?വിളി|സുബ്ഹ\\S*|ളുഹ്\\S*|അസ്ർ|മഗ്‌?രിബ്|ഇശാ"),
  hijri: words("hijri|hijra|arabic( date| month)?", "ഹിജ്റ|അറബി\\S*"),
  malayalam: words("malayalam( date| month)?|kollavarsham|kolla varsham", "മലയാള\\S*|കൊല്ലവർഷം"),
  longWeekend: words("long ?week ?ends?|leave plan\\S*|long breaks?", "നീണ്ട അവധി\\S*"),
  secondSat: words("second saturday|2nd saturday", "രണ്ടാം ശനി\\S*"),
  convert: words("convert\\S*|converter", "മാറ്റുക"),
  birth: words("birth ?star|date of birth|janma\\S*", "ജന്മ ?നക്ഷത്ര\\S*|ജനന\\S*"),
};
const NEXT = words("next|upcoming|coming|adutha", "അടുത്ത\\S*|വരുന്ന");
const COUNTDOWN = words("how many days( (to|until|till|for|left))?|days (to|until|till|left for)", "എത്ര ദിവസം\\S*");
const FILLER = words(
  "when|is|are|was|will|be|what|which|whats|the|a|an|of|on|in|for|at|to|there|date|day of|time|timings?|kerala|this|have|does|do|me|show|list|all|month|week|ennanu|eppol|aanu|undo",
  "എന്നാണ്|എപ്പോ\\S*|എന്ന്|ആണോ|ആണ്|ഉണ്ടോ|ഏത്|എന്താണ്|സമയം|തീയതി|കേരള\\S*|ലെ(?!\\p{L})",
);
const THIS_MONTH = words("this month", "ഈ മാസ\\S*");
const NEXT_MONTH = words("next month", "അടുത്ത മാസ\\S*");

const enMonths = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const townMlNames = (P) => Object.fromEntries(Object.keys(towns).map((t) => [t, P.town("ml", t)]));

const take = (state, pattern) => {
  pattern.lastIndex = 0;
  const hit = pattern.test(state.q);
  if (hit) state.q = state.q.replace(pattern, " ").replace(/\s+/g, " ").trim();
  return hit;
};

const label = (P, iso) => both(
  `${P.weekEn[P.wd(iso)]}, ${P.dom(iso)} ${P.monthEn[P.mon(iso)]} ${P.year(iso)}`,
  `${P.weekMl[P.wd(iso)]}, ${P.dom(iso)} ${P.monthMl[P.mon(iso)]} ${P.year(iso)}`,
);
const until = (P, iso) => {
  const n = P.daysUntil(P.today, iso);
  if (n === 0) return both("today", "ഇന്ന്");
  if (n === 1) return both("tomorrow", "നാളെ");
  if (n === -1) return both("yesterday", "ഇന്നലെ");
  return n > 0 ? both(`in ${n} days`, `${n} ദിവസം കൂടി`) : both(`${-n} days ago`, `${-n} ദിവസം മുമ്പ്`);
};
const openClosed = (P, iso) => {
  const o = P.officeClosed(iso), b = P.bankClosed(iso);
  return both(
    `Government offices ${o ? "closed" : "open"}, banks ${b ? "closed" : "open"}`,
    `സർക്കാർ ഓഫീസ് ${o ? "അവധി" : "തുറക്കും"}, ബാങ്ക് ${b ? "അവധി" : "തുറക്കും"}`,
  );
};
const holidayEntry = (h, kind = "holiday") => ({ iso: h.date, en: h.en, ml: h.ml || h.en, kind });

/** Is this day a holiday, for offices or banks? */
function statusAnswer(P, iso, topic) {
  const closed = topic === "bank" ? P.bankClosed(iso) : P.officeClosed(iso);
  const who = topic === "bank" ? both("banks", "ബാങ്ക്") : both("government offices", "സർക്കാർ ഓഫീസ്");
  const why = both(P.closedReason(iso, "en"), P.closedReason(iso, "ml"));
  // The 2028 government list is not out, so "open" cannot be promised.
  const unsure = !closed && P.year(iso) === 2028;
  const head = unsure
    ? both("Not known yet for 2028", "2028-ലെ വിവരം വന്നിട്ടില്ല")
    : closed
      ? both(`Yes, ${who.en} are closed`, `അതെ, ${who.ml} അവധി`)
      : both(`No, ${who.en} are open`, `ഇല്ല, ${who.ml} തുറക്കും`);
  const date = label(P, iso);
  return {
    iso, head,
    lines: [both(`${date.en}${why.en ? ` · ${why.en}` : ""}`, `${date.ml}${why.ml ? ` · ${why.ml}` : ""}`), openClosed(P, iso)],
  };
}

function dayFacts(P, iso, state, town) {
  const d = town ? P.dayIn(town, iso) : P.day(iso);
  const date = label(P, iso);
  const at = town || (P.townName === "here" ? null : P.townName);
  const place = both(at ? ` · ${at}` : "", at ? ` · ${P.town("ml", at)}` : "");
  const sub = both(date.en + place.en, date.ml + place.ml);
  if (state.prayer) {
    const names = { Fajr: /fajr|subh|subahi|സുബ്ഹ/i, Dhuhr: /dhuhr|zuhr|ളുഹ്/i, Asr: /asr|അസ്ർ/i, Maghrib: /maghrib|മഗ്‌?രിബ്/i, Isha: /isha|ഇശാ/i };
    const one = Object.keys(names).find((k) => names[k].test(state.original));
    const all = both(
      Object.entries(d.prayer).map(([k, v]) => `${k} ${v}`).join(" · "),
      Object.entries(d.prayer).map(([k, v]) => `${P.prayerMl[k]} ${P.time(v, "ml")}`).join(" · "),
    );
    return { iso, head: one ? both(`${one} ${d.prayer[one]}`, `${P.prayerMl[one]} ${P.time(d.prayer[one], "ml")}`) : both("Prayer times", "നമസ്കാര സമയം"), lines: [all, sub] };
  }
  if (state.rahu) {
    const k = P.kalams(d);
    return { iso, head: both(`Rahu Kalam ${P.range(k.rahu, "en")}`, `രാഹുകാലം ${P.range(k.rahu, "ml")}`), lines: [sub] };
  }
  if (state.sun) return { iso, head: both(`Sunrise ${d.sunrise} · Sunset ${d.sunset}`, `ഉദയം ${P.time(d.sunrise, "ml")} · അസ്തമയം ${P.time(d.sunset, "ml")}`), lines: [sub] };
  if (state.star) return { iso, head: both(`${P.star(d.star, "en")} star`, `${d.star} നക്ഷത്രം`), lines: [sub] };
  const cal = state.hijri ? "hijri" : "malayalam";
  const x = P.alt(iso, cal, "en"), y = P.alt(iso, cal, "ml");
  const estimate = x.approx || (cal === "hijri" && x.source === "calc" && iso > P.today);
  return {
    iso,
    head: both(`${x.month} ${x.day}, ${x.year}`, `${y.month} ${y.day}, ${y.year}`),
    lines: [date, ...(estimate ? [both("Estimated date", "ഏകദേശ തീയതി")] : []), openClosed(P, iso)],
  };
}

function monthAnswer(P, data, y, m, bankOnly) {
  const prefix = `${y}-${String(m + 1).padStart(2, "0")}`;
  const list = (bankOnly ? data.bankList : data.holidays).filter((h) => h.date.startsWith(prefix));
  const kind = bankOnly ? both("bank holiday", "ബാങ്ക് അവധി") : both("public holiday", "പൊതു അവധി");
  return {
    answer: {
      head: both(`${list.length} ${kind.en}${list.length === 1 ? "" : "s"} in ${P.monthEn[m]} ${y}`, `${P.monthMl[m]} ${y}: ${list.length} ${kind.ml}`),
      lines: [both(bankOnly ? "Banks also close on Sundays and second and fourth Saturdays." : "Sundays and the second Saturday are also off.", bankOnly ? "ഞായറും രണ്ടും നാലും ശനിയും ബാങ്ക് അവധിയാണ്." : "ഞായറും രണ്ടാം ശനിയും അവധിയാണ്.")],
    },
    results: list.map((h) => holidayEntry(h, bankOnly ? "bank" : "holiday")),
  };
}

function distance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length];
}

const known = "onam thiruvonam vishu christmas easter deepavali diwali bakrid ramzan muharram sivarathri republic independence gandhi ambedkar mahanavami vijayadasami sreekrishna nabidinam".split(" ");
/** The closest festival word for a misspelling such as "chrismas". */
function correct(phrase) {
  const word = phrase.toLowerCase();
  if (!/^[a-z]{4,}$/.test(word)) return null;
  const best = known.map((k) => [distance(word, k), k]).sort((a, b) => a[0] - b[0])[0];
  return best[0] > 0 && best[0] <= (word.length >= 7 ? 2 : 1) ? best[1] : null;
}

const named = (P, data, phrase) => search(P, data, phrase).filter((r) => r.kind === "holiday" || r.kind === "bank");
const describe = (P, hit) => {
  const date = label(P, hit.iso), left = until(P, hit.iso);
  return {
    iso: hit.iso,
    head: both(`${hit.en}: ${date.en}`, `${hit.ml}: ${date.ml}`),
    lines: [both(left.en, left.ml), openClosed(P, hit.iso)],
  };
};

export function ask(P, data, query) {
  const original = String(query).normalize("NFC").trim();
  if (!original) return { answer: null, results: [] };
  const state = { original, q: original.toLowerCase().replace(/[?!.,;:'"]+(?!\d)/g, " ").replace(/\s+/g, " ").trim() };
  const done = (answer, results = []) => ({ answer, results });

  // A plain date keeps its separators.
  const typed = parseDate(original, P);
  if (typed) return done(dayFacts(P, typed, state));

  let offset = null;
  for (const [n, pattern] of DAY_WORDS) if (offset === null && take(state, pattern)) offset = n;
  const later = state.q.match(/(?:in|after) (\d{1,3}) days?|(\d{1,3}) ?ദിവസം (?:കഴിഞ്ഞ്|ശേഷം)/u);
  if (later) {
    offset = Number(later[1] || later[2]);
    state.q = state.q.replace(later[0], " ").trim();
  }
  const countdown = take(state, COUNTDOWN);
  const thisMonth = take(state, THIS_MONTH), nextMonth = take(state, NEXT_MONTH);
  const next = take(state, NEXT);
  const year = state.q.match(/(?<!\d)(202[678])(?!\d)/)?.[1];
  if (year) state.q = state.q.replace(year, " ").trim();
  const town = Object.entries(townMlNames(P)).find(([en, ml]) => state.q.includes(en.toLowerCase()) || state.q.includes(ml));
  if (town) state.q = state.q.replace(town[0].toLowerCase(), " ").replace(town[1], " ").trim();
  // "birth star" and "second saturday" must be read before "star" and "holiday".
  for (const key of ["birth", "longWeekend", "secondSat", "convert", "prayer", "rahu", "sun", "bank", "office", "holiday", "star", "hijri", "malayalam"]) state[key] = take(state, TOPICS[key]);
  take(state, FILLER);
  take(state, FILLER);
  const rest = state.q;

  if (state.birth) return done({ head: both("Birth star finder", "ജന്മനക്ഷത്രം കണ്ടെത്താം"), lines: [], href: "nakshatra-finder/" });
  if (state.convert) return done({ head: both("Malayalam date converter", "മലയാളം തീയതി കൺവെർട്ടർ"), lines: [], href: "malayalam-date-converter/" });
  if (state.longWeekend) {
    const list = P.longBreaks(2027, 20).filter((b) => b.to >= P.today);
    return done({
      head: both(`${list.length} long breaks ahead in 2027`, `2027-ൽ ${list.length} നീണ്ട അവധികൾ`),
      lines: list.slice(0, 4).map((b) => both(
        `${P.short(b.from, "en")} – ${P.short(b.to, "en")}: ${b.days} days, ${b.leave.length ? `${b.leave.length} leave` : "no leave"}`,
        `${P.short(b.from, "ml")} – ${P.short(b.to, "ml")}: ${b.days} ദിവസം, ${b.leave.length ? `${b.leave.length} ലീവ്` : "ലീവ് വേണ്ട"}`,
      )),
      href: "2027/long-weekends/",
    });
  }
  if (state.secondSat) {
    const days = [];
    for (let d = P.today < FIRST ? FIRST : P.today; d <= LAST && days.length < 4; d = shift(d, 1)) if (P.secondSat(d)) days.push(d);
    return done(describe(P, { iso: days[0], en: "Next second Saturday", ml: "അടുത്ത രണ്ടാം ശനി" }), days.slice(1).map((iso) => ({ iso, en: "Second Saturday", ml: "രണ്ടാം ശനി", kind: "date" })));
  }

  // A date inside a question: "is 15 may a holiday", "malayalam date 15 may".
  const inside = rest && parseDate(rest, P);
  if (inside) return done(state.holiday || state.bank || state.office ? statusAnswer(P, inside, state.bank ? "bank" : "office") : dayFacts(P, inside, state, town?.[0]));

  // Month names, unless the words are a holiday such as "May Day".
  const monthWord = enMonths.findIndex((m) => rest === m || (rest.length === 3 && m.startsWith(rest)));
  const monthMl = P.monthMl.findIndex((m) => rest && fold(rest).startsWith(fold(m).slice(0, -1)));
  const month = monthWord >= 0 ? monthWord : monthMl;
  if (thisMonth || nextMonth) {
    const base = new Date(P.today + "T00:00:00Z");
    base.setUTCDate(1);
    if (nextMonth) base.setUTCMonth(base.getUTCMonth() + 1);
    const { answer, results } = monthAnswer(P, data, base.getUTCFullYear(), base.getUTCMonth(), state.bank);
    return done(answer, results);
  }
  if (month >= 0) {
    const current = `${P.today.slice(0, 4)}-${String(month + 1).padStart(2, "0")}`;
    const y = year ? Number(year) : current >= P.today.slice(0, 7) && current >= FIRST.slice(0, 7) ? Number(current.slice(0, 4)) : 2027;
    const { answer, results } = monthAnswer(P, data, y, month, state.bank);
    return done(answer, results);
  }

  // A weekday on its own: "friday", "next monday", "വെള്ളി".
  let weekday = P.weekEn.findIndex((w) => rest === w.toLowerCase());
  if (weekday < 0) weekday = P.weekMl.findIndex((w) => rest.startsWith(w));
  if (weekday >= 0 && offset === null) offset = (weekday - P.wd(P.today) + 7) % 7 || (next ? 7 : 0);

  // A named holiday: "when is onam", "bank open on christmas".
  if (rest.length >= 2 && weekday < 0) {
    let hits = named(P, data, rest), fixed = null;
    if (!hits.length) {
      fixed = correct(rest);
      if (fixed) hits = named(P, data, fixed);
    }
    if (year) hits = hits.filter((h) => h.iso.startsWith(year));
    // For Onam, lead with Thiruvonam.
    const lead = hits.find((h) => h.en === "Thiruvonam") || hits[0];
    if (lead) {
      const answer = describe(P, lead);
      if (countdown) answer.head = both(`${lead.en} is ${until(P, lead.iso).en}`, `${lead.ml}: ${until(P, lead.iso).ml}`);
      if (countdown) answer.lines[0] = label(P, lead.iso);
      if (fixed) answer.lines.unshift(both(`Showing results for “${fixed}”`, `“${fixed}” എന്നതിന്റെ ഫലം`));
      return done(answer, hits.filter((h) => h !== lead));
    }
  }

  if (offset !== null) {
    const iso = shift(P.today, offset);
    if (iso < FIRST || iso > LAST) return done({ head: both("Outside this calendar", "കലണ്ടറിന് പുറത്ത്"), lines: [both("It covers December 2026 to December 2028.", "2026 ഡിസംബർ മുതൽ 2028 ഡിസംബർ വരെ.")] });
    if (state.prayer || state.rahu || state.sun || state.star || state.hijri || state.malayalam) return done(dayFacts(P, iso, state, town?.[0]));
    return done(state.holiday || state.bank || state.office ? statusAnswer(P, iso, state.bank ? "bank" : "office") : dayFacts(P, iso, state));
  }

  // "next holiday", "next bank holiday"
  if (!rest && (state.holiday || state.bank)) {
    const list = state.bank ? data.bankList : data.holidays;
    const ahead = list.filter((h) => h.date > P.today);
    if (ahead.length) {
      const answer = describe(P, holidayEntry(ahead[0]));
      if (state.bank) {
        let closed = shift(P.today, 1);
        while (!P.bankClosed(closed)) closed = shift(closed, 1);
        const d = label(P, closed);
        answer.lines.push(both(`Banks are next closed on ${d.en}`, `ബാങ്ക് ഇനി അടയ്ക്കുന്നത് ${d.ml}`));
      }
      return done(answer, ahead.slice(1, 5).map((h) => holidayEntry(h, state.bank ? "bank" : "holiday")));
    }
  }

  // "rahu kalam", "asr time kozhikode": no day given means today.
  if (!rest && (state.prayer || state.rahu || state.sun || state.star || state.hijri || state.malayalam || town)) {
    if (town && !state.rahu && !state.sun && !state.star) state.prayer = true;
    return done(dayFacts(P, P.today < FIRST ? FIRST : P.today, state, town?.[0]));
  }

  // Malayalam months, star names and anything else.
  return done(null, search(P, data, rest || original));
}
