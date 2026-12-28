// Calendar logic for the app. No DOM here, so it can be tested in Node.
import { almanac, malayalam, shift, time, todayIST, towns } from "../almanac.mjs";

export { shift, towns };

export const FIRST = "2026-12-01";
export const LAST = "2028-12-31";

export const monthEn = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const monthMl = ["ജനുവരി", "ഫെബ്രുവരി", "മാർച്ച്", "ഏപ്രിൽ", "മേയ്", "ജൂൺ", "ജൂലൈ", "ഓഗസ്റ്റ്", "സെപ്റ്റംബർ", "ഒക്ടോബർ", "നവംബർ", "ഡിസംബർ"];
export const weekEn = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const weekMl = ["ഞായർ", "തിങ്കൾ", "ചൊവ്വ", "ബുധൻ", "വ്യാഴം", "വെള്ളി", "ശനി"];
const weekMlShort = ["ഞാ", "തി", "ചൊ", "ബു", "വ്യാ", "വെ", "ശ"];
export const prayerMl = { Fajr: "സുബ്ഹ്", Dhuhr: "ളുഹ്ർ", Asr: "അസ്ർ", Maghrib: "മഗ്‌രിബ്", Isha: "ഇശാ" };
const townMl = {
  Thiruvananthapuram: "തിരുവനന്തപുരം", Kollam: "കൊല്ലം", Pathanamthitta: "പത്തനംതിട്ട", Alappuzha: "ആലപ്പുഴ",
  Kottayam: "കോട്ടയം", Painavu: "പൈനാവ്", Kochi: "കൊച്ചി", Thrissur: "തൃശ്ശൂർ", Palakkad: "പാലക്കാട്",
  Malappuram: "മലപ്പുറം", Kozhikode: "കോഴിക്കോട്", Kalpetta: "കൽപ്പറ്റ", Kannur: "കണ്ണൂർ", Kasaragod: "കാസർഗോഡ്",
};
const tithiMl = {
  Krishna: "കൃഷ്ണ", Shukla: "ശുക്ല", Pratipada: "പ്രഥമ", Dwitiya: "ദ്വിതീയ", Tritiya: "തൃതീയ", Chaturthi: "ചതുർഥി",
  Panchami: "പഞ്ചമി", Shashthi: "ഷഷ്ഠി", Saptami: "സപ്തമി", Ashtami: "അഷ്ടമി", Navami: "നവമി", Dashami: "ദശമി",
  Ekadashi: "ഏകാദശി", Dwadashi: "ദ്വാദശി", Trayodashi: "ത്രയോദശി", Chaturdashi: "ചതുർദശി", Pournami: "പൗർണമി", Amavasya: "അമാവാസി",
};
export const mlMonthEn = {
  "വൃശ്ചികം": "Vrischikam", "ധനു": "Dhanu", "മകരം": "Makaram", "കുംഭം": "Kumbham", "മീനം": "Meenam", "മേടം": "Medam",
  "ഇടവം": "Edavam", "മിഥുനം": "Midhunam", "കർക്കിടകം": "Karkidakam", "ചിങ്ങം": "Chingam", "കന്നി": "Kanni", "തുലാം": "Thulam",
};
export const starNames = "Ashwathi Bharani Karthika Rohini Makayiram Thiruvathira Punartham Pooyam Ayilyam Makam Pooram Uthram Atham Chithira Chothi Vishakham Anizham Thrikketta Moolam Pooradam Uthradam Thiruvonam Avittam Chathayam Pooruruttathi Uthrattathi Revathi".split(" ");
export const starMl = "അശ്വതി ഭരണി കാർത്തിക രോഹിണി മകയിരം തിരുവാതിര പുണർതം പൂയം ആയില്യം മകം പൂരം ഉത്രം അത്തം ചിത്തിര ചോതി വിശാഖം അനിഴം തൃക്കേട്ട മൂലം പൂരാടം ഉത്രാടം തിരുവോണം അവിട്ടം ചതയം പൂരുരുട്ടാതി ഉത്രട്ടാതി രേവതി".split(" ");
const altMonths = {
  hijri: {
    en: ["Muharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Jumada al-Awwal", "Jumada al-Thani", "Rajab", "Shaban", "Ramadan", "Shawwal", "Dhu al-Qadah", "Dhu al-Hijjah"],
    ml: ["മുഹറം", "സഫർ", "റബീഉൽ അവ്വൽ", "റബീഉൽ ആഖിർ", "ജമാദുൽ അവ്വൽ", "ജമാദുൽ ആഖിർ", "റജബ്", "ശഅബാൻ", "റമദാൻ", "ശവ്വാൽ", "ദുൽ ഖഅദ്", "ദുൽ ഹിജ്ജ"],
  },
  indian: {
    en: ["Chaitra", "Vaishakha", "Jyeshtha", "Ashadha", "Shravana", "Bhadra", "Ashvin", "Kartika", "Agrahayana", "Pausha", "Magha", "Phalguna"],
    ml: ["ചൈത്രം", "വൈശാഖം", "ജ്യേഷ്ഠം", "ആഷാഢം", "ശ്രാവണം", "ഭാദ്രം", "ആശ്വിനം", "കാർത്തികം", "അഗ്രഹായണം", "പൗഷം", "മാഘം", "ഫാൽഗുനം"],
  },
};
export const calendars = {
  malayalam: { en: "Kollam era", ml: "കൊല്ലവർഷം", short: { en: "Kollam", ml: "കൊല്ലം" } },
  hijri: { en: "Hijri", ml: "ഹിജ്റ", short: { en: "Hijri", ml: "ഹിജ്റ" } },
  indian: { en: "Saka", ml: "ശകവർഷം", short: { en: "Saka", ml: "ശക" } },
};
// Weekday → which eighth of daylight (1-based), Sunday first.
const eighths = { rahu: [8, 2, 7, 5, 6, 4, 3], yama: [5, 4, 3, 2, 1, 7, 6], gulika: [7, 6, 5, 4, 3, 2, 1] };

// The fallback library (used for 2028) spells some months differently.
const mlSpelling = { "കർക്കടകം": "കർക്കിടകം" };
const mlOf = (iso) => {
  const m = malayalam(iso);
  return { ...m, name: mlSpelling[m.name] || m.name };
};
const date = (iso) => new Date(iso + "T00:00:00Z");
const paths = {
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  grid: "M4 5h16v15H4zM4 10h16M9 5v15M14 5v15M8 3v4M16 3v4",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  check: "M5 12.5l4.5 4.5L19 7.5",
  plus: "M12 5v14M5 12h14",
  share: "M12 15V4M8 7.5L12 3.5l4 4M6 12H5v8h14v-8h-1",
  more: "M5 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM19 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4.5 4.5",
  x: "M6 6l12 12M18 6L6 18",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
};

/** Build the calendar from the published data files. */
export function createCalendar({ holidays, bank, hijri, town = "Thiruvananthapuram", now = () => new Date() }) {
  const holByIso = Object.fromEntries(holidays.map((h) => [h.date, h]));
  const bankSet = new Set(bank);
  const days = new Map();
  let here = null; // [lat, lon] when the visitor shares their location
  const sakaFmt = new Intl.DateTimeFormat("en-u-ca-indian", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" });
  const clockText = (d) => time(d).replace(/\u202f/g, " ");

  const P = {
    calendars, monthEn, monthMl, weekEn, weekMl, prayerMl, shift, date,
    holidays,
    get today() {
      return todayIST();
    },
    get townName() {
      return town;
    },
    /** Times are calculated for this point. Rounded to about 1 km. */
    setHere(lat, lon) {
      here = [Math.round(lat * 100) / 100, Math.round(lon * 100) / 100];
      town = "here";
      days.clear();
      return here;
    },
    setTown(name) {
      if (!towns[name] || name === town) return;
      town = name;
      days.clear();
    },
    town(lang, name = town) {
      if (name === "here") return lang === "ml" ? "എന്റെ സ്ഥലം" : "My location";
      return lang === "ml" ? townMl[name] : name;
    },
    day(iso) {
      let d = days.get(iso);
      if (d) return d;
      const m = mlOf(iso), a = almanac(iso, town === "here" ? here : town), s = a.solar;
      d = {
        iso, mlMonth: m.name, mlDay: m.day, mlYear: m.year, mlApprox: Boolean(m.approx), star: a.star, tithi: a.tithi,
        sunrise: clockText(s.sunrise), sunset: clockText(s.sunset), sunriseMs: +s.sunrise, sunsetMs: +s.sunset,
        rahuWindow: a.rahuWindow,
        prayer: { Fajr: clockText(s.fajr), Dhuhr: clockText(s.dhuhr), Asr: clockText(s.asr), Maghrib: clockText(s.maghrib), Isha: clockText(s.isha) },
      };
      days.set(iso, d);
      return d;
    },
    /** Sun and prayer times for a town without changing the chosen one. */
    dayIn(name, iso) {
      const s = almanac(iso, name).solar;
      return {
        iso, sunrise: clockText(s.sunrise), sunset: clockText(s.sunset), sunriseMs: +s.sunrise, sunsetMs: +s.sunset,
        prayer: { Fajr: clockText(s.fajr), Dhuhr: clockText(s.dhuhr), Asr: clockText(s.asr), Maghrib: clockText(s.maghrib), Isha: clockText(s.isha) },
        star: almanac(iso, name).star,
      };
    },
    inRange: (iso) => iso >= FIRST && iso <= LAST,
    hol: (iso) => holByIso[iso],
    wd: (iso) => date(iso).getUTCDay(),
    dom: (iso) => date(iso).getUTCDate(),
    mon: (iso) => date(iso).getUTCMonth(),
    year: (iso) => date(iso).getUTCFullYear(),
    secondSat: (iso) => P.wd(iso) === 6 && P.dom(iso) >= 8 && P.dom(iso) <= 14,
    officeClosed: (iso) => P.wd(iso) === 0 || P.secondSat(iso) || Boolean(holByIso[iso]),
    bankClosed(iso) {
      const n = P.dom(iso);
      return P.wd(iso) === 0 || (P.wd(iso) === 6 && ((n >= 8 && n <= 14) || (n >= 22 && n <= 28))) || bankSet.has(iso);
    },
    closedReason(iso, lang) {
      const h = holByIso[iso];
      if (h) return P.holName(h, lang);
      if (P.wd(iso) === 0) return lang === "ml" ? "ഞായർ" : "Sunday";
      if (P.secondSat(iso)) return lang === "ml" ? "രണ്ടാം ശനി" : "Second Saturday";
      return "";
    },
    holName: (h, lang) => (lang === "ml" && h.ml ? h.ml : h.en),
    nextHoliday: (iso) => holidays.find((h) => h.date > iso),
    daysUntil: (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5),
    star: (name, lang) => (lang === "ml" ? name : starNames[starMl.indexOf(name)] || name),
    tithi: (d, lang) => (lang === "ml" ? d.tithi.split(" ").map((w) => tithiMl[w] || w).join(" ") : d.tithi),
    wShort: (i, lang) => (lang === "ml" ? weekMlShort[i] : weekEn[i].slice(0, 3)),
    short(iso, lang) {
      const m = (lang === "ml" ? monthMl : monthEn)[P.mon(iso)];
      return `${P.dom(iso)} ${lang === "ml" ? m : m.slice(0, 3)}`;
    },
    long(iso, lang) {
      const m = (lang === "ml" ? monthMl : monthEn)[P.mon(iso)];
      const w = (lang === "ml" ? weekMl : weekEn)[P.wd(iso)];
      return `${w}, ${P.dom(iso)} ${m} ${P.year(iso)}`;
    },
    /** Secondary date in the chosen calendar. */
    alt(iso, cal, lang) {
      const l = lang === "ml" ? "ml" : "en";
      if (cal === "malayalam") {
        const m = mlOf(iso);
        return { day: m.day, month: l === "ml" ? m.name : mlMonthEn[m.name] || m.name, year: m.year, approx: Boolean(m.approx) };
      }
      if (cal === "hijri") {
        const h = hijri.findLast((x) => x.start <= iso);
        return { day: P.daysUntil(h.start, iso) + 1, month: altMonths.hijri[l][h.month - 1], year: String(h.year), source: h.source };
      }
      const p = Object.fromEntries(sakaFmt.formatToParts(date(iso)).map((x) => [x.type, x.value]));
      return { day: +p.day, month: altMonths.indian[l][p.month - 1], year: p.year };
    },
    /** Weeks for a month grid, Sunday first. null pads. */
    weeks(y, m) {
      const first = `${y}-${String(m + 1).padStart(2, "0")}-01`;
      const cells = Array(P.wd(first)).fill(null);
      for (let d = first; P.mon(d) === m; d = shift(d, 1)) cells.push(d);
      while (cells.length % 7) cells.push(null);
      return cells;
    },
    /** Minutes since midnight IST. */
    istMinutes: (ms) => Math.round((((ms / 6e4 + 330) % 1440) + 1440) % 1440),
    nowMinutes: () => P.istMinutes(now().getTime()),
    clock(min) {
      const h = Math.floor(min / 60), m = min % 60;
      return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
    },
    /** "6:35 AM" → "രാവിലെ 6:35" */
    time(str, lang) {
      if (lang !== "ml") return str;
      const [, h, m, ap] = str.match(/(\d+):(\d+)\s*(AM|PM)/), H = (+h % 12) + (ap === "PM" ? 12 : 0);
      return `${H < 12 ? "രാവിലെ" : H < 15 ? "ഉച്ചയ്ക്ക്" : H < 19 ? "വൈകിട്ട്" : "രാത്രി"} ${h}:${m}`;
    },
    range([a, b], lang) {
      const x = P.time(P.clock(a), lang), y = P.time(P.clock(b), lang);
      if (lang !== "ml") return `${x.replace(/ [AP]M/, "")}–${y}`;
      return x.split(" ")[0] === y.split(" ")[0] ? `${x}–${y.split(" ")[1]}` : `${x} – ${y}`;
    },
    /** Rahu Kalam, Yamagandam and Gulika as [startMin, endMin] IST. */
    kalams(d) {
      const rise = P.istMinutes(d.sunriseMs), part = (P.istMinutes(d.sunsetMs) - rise) / 8, w = P.wd(d.iso);
      return Object.fromEntries(Object.entries(eighths).map(([k, v]) => [k, [Math.round(rise + (v[w] - 1) * part), Math.round(rise + v[w] * part)]]));
    },
    /** Runs of days off that cost at most two leave days. */
    longBreaks(year, limit = 8) {
      const all = [];
      for (let d = `${year}-01-01`; d <= `${year}-12-31`; d = shift(d, 1)) all.push(d);
      const found = [];
      for (let i = 0; i < all.length; i++)
        for (let j = i + 3; j < Math.min(i + 12, all.length); j++) {
          if (!P.officeClosed(all[i]) || !P.officeClosed(all[j])) continue;
          if ((i > 0 && P.officeClosed(all[i - 1])) || (j < all.length - 1 && P.officeClosed(all[j + 1]))) continue;
          const span = all.slice(i, j + 1), leave = span.filter((x) => !P.officeClosed(x));
          if (leave.length > 2 || !span.some((x) => holByIso[x])) continue;
          found.push({ from: all[i], to: all[j], days: span.length, leave });
        }
      return found
        .filter((b) => !found.some((o) => o !== b && o.leave.length <= b.leave.length && o.from <= b.from && o.to >= b.to && o.days > b.days))
        .sort((a, b) => b.days / (b.leave.length + 1) - a.days / (a.leave.length + 1) || a.from.localeCompare(b.from))
        .slice(0, limit)
        .sort((a, b) => a.from.localeCompare(b.from));
    },
    esc: (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]),
    icon: (name, size = 22) =>
      `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`,
  };
  return P;
}

/** Shape the published JSON files into createCalendar input. */
export function fromPublished({ calendar, bank, hijri, extra, next = { events: [] } }) {
  const row = (e) => ({ date: e.date, en: e.name.replace(/ \(Birthday.*\)/, ""), ml: e.malayalam_name || "", moon: Boolean(e.moon_dependent) });
  return {
    holidays: [...extra.map(row), ...calendar.events.filter((e) => /^[PW]/.test(e.id)).map(row), ...next.events.map((e) => ({ ...row(e), fixed: true }))].sort((a, b) => a.date.localeCompare(b.date)),
    bank: bank.events.filter((e) => !e.regular_closure).map((e) => e.date),
    bankList: bank.events.filter((e) => !e.regular_closure).map(row),
    hijri,
  };
}
