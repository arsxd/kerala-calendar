import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
  Qibla,
} from "adhan";
import { EclipticGeoMoon, MoonPhase } from "astronomy-engine";
import { Kollavarsham } from "kollavarsham";

// Approximate town centres. All calculations are local, in Indian Standard Time.
export const towns = {
  Thiruvananthapuram: [8.5241, 76.9366],
  Kollam: [8.8932, 76.6141],
  Pathanamthitta: [9.2648, 76.787],
  Alappuzha: [9.4981, 76.3388],
  Kottayam: [9.5916, 76.5222],
  Painavu: [9.849, 76.941],
  Kochi: [9.9312, 76.2673],
  Thrissur: [10.5276, 76.2144],
  Palakkad: [10.7867, 76.6548],
  Malappuram: [11.051, 76.0711],
  Kozhikode: [11.2588, 75.7804],
  Kalpetta: [11.61, 76.083],
  Kannur: [11.8745, 75.3704],
  Kasaragod: [12.4996, 74.9869],
};
export const dayMs = 86400000;
export const shift = (iso, n) =>
  new Date(Date.parse(iso) + n * dayMs).toISOString().slice(0, 10);
export const todayIST = () =>
  new Date(Date.now() + 19800000).toISOString().slice(0, 10);
const timeZone = "Asia/Kolkata";
const clock = new Intl.DateTimeFormat("en-US", {
  timeZone,
  hour: "numeric",
  minute: "2-digit",
});
export const time = (d) => clock.format(d);
const months =
  "ചിങ്ങം കന്നി തുലാം വൃശ്ചികം ധനു മകരം കുംഭം മീനം മേടം ഇടവം മിഥുനം കർക്കിടകം".split(
    " ",
  );
// Civil month starts, indexed by the Gregorian month. See README for sources.
const starts = {
  2026: [15, 13, 15, 14, 15, 15, 17, 17, 17, 18, 17, 16],
  2027: [15, 13, 15, 15, 15, 16, 17, 18, 18, 18, 17, 17],
};
export function malayalam(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const index = d < starts[y]?.[m - 1] ? m - 2 : m - 1;
  const start = index < 0 ? starts[y - 1]?.[11] : starts[y]?.[index];
  if (!start) {
    const approx = new Kollavarsham({
      system: "SuryaSiddhanta",
      latitude: 10,
      longitude: 76.2,
    }).fromGregorianDate(new Date(y, m - 1, d, 12));
    return {
      name: approx.mlMasaName,
      day: approx.date,
      year: approx.year,
      approx: true,
    };
  }
  return {
    name: months[(index + 5) % 12],
    day: 1 + (Date.parse(iso) - Date.UTC(y, index, start)) / dayMs,
    year: y - (index >= 7 ? 824 : 825),
    month: ((index + 5) % 12) + 1,
  };
}
const stars =
  "അശ്വതി ഭരണി കാർത്തിക രോഹിണി മകയിരം തിരുവാതിര പുണർതം പൂയം ആയില്യം മകം പൂരം ഉത്രം അത്തം ചിത്തിര ചോതി വിശാഖം അനിഴം തൃക്കേട്ട മൂലം പൂരാടം ഉത്രാടം തിരുവോണം അവിട്ടം ചതയം പൂരുരുട്ടാതി ഉത്രട്ടാതി രേവതി".split(
    " ",
  );
const phases = [
  "New moon",
  "Waxing crescent",
  "First quarter",
  "Waxing gibbous",
  "Full moon",
  "Waning gibbous",
  "Last quarter",
  "Waning crescent",
];
const tithis =
  "Pratipada Dwitiya Tritiya Chaturthi Panchami Shashthi Saptami Ashtami Navami Dashami Ekadashi Dwadashi Trayodashi Chaturdashi".split(
    " ",
  );
/** Star at an instant. `edge` means a change of star is within about half an hour. */
export function starAt(instant) {
  // Approximate Lahiri ayanamsa in degrees relative to J2000.
  const offset = 23.857 + (((instant - Date.UTC(2000, 0, 1, 12)) / dayMs / 365.2425) * 50.29) / 3600;
  const longitude = (EclipticGeoMoon(instant).lon - offset + 360) % 360;
  const position = (longitude * 27) / 360;
  return { index: Math.floor(position), edge: Math.min(position % 1, 1 - (position % 1)) < 0.022 };
}
export function almanac(iso, town, hanafi = false) {
  const point = new Coordinates(...(Array.isArray(town) ? town : towns[town]));
  const params = CalculationMethod.Karachi();
  params.madhab = hanafi ? Madhab.Hanafi : Madhab.Shafi;
  const solar = new PrayerTimes(point, new Date(iso + "T12:00:00"), params);
  const { sunrise, sunset } = solar;
  const phase = MoonPhase(sunrise);
  const t = Math.floor(phase / 12);
  const slot = [7, 1, 6, 4, 5, 3, 2][new Date(iso).getUTCDay()];
  const eighth = (sunset - sunrise) / 8;
  const rahuWindow = [slot, slot + 1].map(
    (i) => +sunrise + Math.round((i * eighth) / 60000) * 60000,
  );
  const rahu = rahuWindow.map(time).join(" – ");
  return {
    solar,
    rahu,
    rahuWindow,
    qibla: Math.round(Qibla(point)),
    star: stars[starAt(sunrise).index],
    phase: phases[Math.round(phase / 45) % 8],
    tithi:
      t === 14
        ? "Pournami"
        : t === 29
          ? "Amavasya"
          : (t < 15 ? "Shukla " : "Krishna ") + tithis[t % 15],
  };
}
const formatters = new Map();
function dateFormatter(calendar) {
  if (formatters.has(calendar)) return formatters.get(calendar);
  const fmt = new Intl.DateTimeFormat("en-IN", {
    timeZone,
    calendar,
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  formatters.set(calendar, fmt);
  return fmt;
}
export function alternateDate(iso, calendar) {
  if (calendar === "malayalam") return malayalam(iso);
  const fmt = dateFormatter(calendar);
  if (fmt.resolvedOptions().calendar !== calendar) return null;
  const parts = Object.fromEntries(
    fmt.formatToParts(new Date(iso)).map(({ type, value }) => [type, value]),
  );
  return {
    day: Number(parts.day),
    name: parts.month,
    year: parts.year,
    approx: calendar === "islamic-civil",
  };
}
export function era(iso, calendar) {
  const fmt = dateFormatter(calendar);
  return fmt.resolvedOptions().calendar === calendar
    ? fmt.format(new Date(iso))
    : "Unavailable";
}
