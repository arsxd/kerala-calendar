// Kerala Calendar app: state, views and events.
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { createCalendar, fromPublished, towns, FIRST, LAST } from "./core.js";
import "./app.css";
import { ask } from "./smart.js";
import { SITE, SOURCE, SUPPORT, FEEDBACK_KEY } from "./site.js";
import { sendFeedback } from "./feedback.js";
import { buildOf, newerBuild } from "./update.js";
import { shareView } from "./share.js";
import { TOOLS, toolScreen, toolResults } from "./tools.js";

const L = {
  ml: { mark: "കേരള <span>കലണ്ടർ</span>", month: "മാസം", today: "ഇന്ന്", hol: "അവധികൾ", prev: "മുൻ മാസം", next: "അടുത്ത മാസം",
    star: "നക്ഷത്രം", tithi: "തിഥി", rise: "ഉദയം", set: "അസ്തമയം", rahu: "രാഹുകാലം", kollam: "കൊല്ലവർഷം",
    yesterday: "ഇന്നലെ", tomorrow: "നാളെ", backToday: "ഇന്ന്", nextHol: "അടുത്ത അവധി", inDays: (n) => n === 1 ? "നാളെ" : `${n} ദിവസം കൂടി`,
    legend: "<b>ചുവപ്പ്</b> = സർക്കാർ ഓഫീസുകൾക്ക് അവധി", swipe: "ഇടത്തോട്ട് വലിച്ചാൽ അടുത്ത ദിവസം",
    listTitle: "2027 പൊതു അവധികൾ", listSub: (n) => `സർക്കാർ ഓഫീസുകൾക്ക് · ${n} ദിവസം`, tipsTitle: "ലീവ് എടുത്താൽ നീണ്ട അവധി",
    tipsSub: "ഞായറും രണ്ടാം ശനിയും ചേർത്ത്. ഓഫീസിൽ ചോദിച്ച് ഉറപ്പാക്കുക.", days: "ദിവസം", leave: "ലീവ്", noLeave: "ലീവ് വേണ്ട",
    moon: "* ചന്ദ്രദർശനം അനുസരിച്ച് തീയതി മാറാം.", out: "ഈ തീയതിയുടെ വിവരം ലഭ്യമല്ല", closed: "അവധി",
    sub: "കൂടുതൽ", second: "രണ്ടാം കലണ്ടർ", town: "സ്ഥലം", approx: "കേരളത്തിലെ ഖാസിമാർ മാസപ്പിറവി പ്രഖ്യാപിക്കുമ്പോൾ തീയതി ഉറപ്പാകും. അതുവരെ ഒരു ദിവസം മാറാം.", approxShort: "ഏകദേശം",
    srcQazi: "കേരളത്തിലെ ഖാസിമാർ പ്രഖ്യാപിച്ചത്", srcGovt: "കേരള സർക്കാർ അവധി പട്ടികയുമായി ഒത്തുനോക്കിയത്", srcCalc: "ഏകദേശം · മാസപ്പിറവി കണ്ടാൽ ഉറപ്പാകും",
    fromMaghrib: (tm, d) => `മഗ്‌രിബ് (${tm}) മുതൽ ${d}`,
    yama: "യമഗണ്ഡം", gulika: "ഗുളികകാലം", prayer: "നമസ്കാര സമയം",
    ctaT: "ഈ അവധികൾ നിങ്ങളുടെ ഫോൺ കലണ്ടറിൽ", ctaS: "ഒരിക്കൽ ചേർത്താൽ മതി, പുതിയ തീയതികൾ തനിയെ വരും",
    subT: "അവധികൾ ഫോൺ കലണ്ടറിൽ", subP: "ഒരിക്കൽ സബ്സ്ക്രൈബ് ചെയ്താൽ മതി. തിരുത്തലുകളും അടുത്ത വർഷത്തെ തീയതികളും തനിയെ വരും.",
    more: "മറ്റ് കലണ്ടറുകൾ (ബാങ്ക്, നിയന്ത്രിത അവധി)", adding: "ചേർക്കുന്നത്", s2: "ഏത് കലണ്ടർ ആപ്പ്?", s3: "ശരിയായോ എന്ന് നോക്കാം",
    gsteps: "Google Calendar-ൽ ചേർക്കാൻ:", close: "അടയ്ക്കുക", upT: "പുതിയ പതിപ്പ് വന്നു", upS: "പുതുക്കിയാൽ ഏറ്റവും പുതിയ വിവരങ്ങൾ കിട്ടും.", upB: "പുതുക്കുക", find: "തിരയുക", findHint: "എന്തും ചോദിക്കാം: നാളെ അവധിയുണ്ടോ?", findNone: "ഒന്നും കണ്ടില്ല. അവധിയുടെ പേരോ തീയതിയോ മാസമോ ടൈപ്പ് ചെയ്യൂ.", upcoming: "വരാനുള്ള അവധികൾ", office: "ഓഫീസ്", bankS2: "ബാങ്ക്", isOpen: "തുറക്കും", isClosed: "അവധി", bankOnly: "ബാങ്ക് അവധി മാത്രം", bankOpen: "ബാങ്ക് തുറക്കും", daysAgo: (n) => `${n} ദിവസം മുമ്പ്`, todayW: "ഇന്ന്", tools: "ഉപകരണങ്ങൾ", longW: "നീണ്ട അവധികൾ", bankH: "ബാങ്ക് അവധികൾ", convert: "മലയാളം തീയതി കൺവെർട്ടർ", birth: "ജന്മനക്ഷത്രം കണ്ടെത്താം", about: "ഞങ്ങളെക്കുറിച്ച്", aboutText: "സൗജന്യം, പരസ്യമില്ല, അക്കൗണ്ട് വേണ്ട.", source: "ഓപ്പൺ സോഴ്സ് (MIT) · GitHub", reportShort: "തെറ്റ് അറിയിക്കുക", coffee: "Buy me a coffee", fbTitle: "അഭിപ്രായം / തെറ്റ് അറിയിക്കുക", fbMessage: "എന്താണ് പറയാനുള്ളത്?", fbEmail: "ഇമെയിൽ (നിർബന്ധമില്ല)", fbSend: "അയയ്ക്കുക", fbSending: "അയയ്ക്കുന്നു…", fbThanks: "കിട്ടി. നന്ദി!", fbFail: "അയയ്ക്കാനായില്ല. ഇന്റർനെറ്റ് നോക്കി വീണ്ടും ശ്രമിക്കൂ.", fbNote: "സന്ദേശം Web3Forms വഴി ഇമെയിലായി അയയ്ക്കും.", open: "തുറക്കുക →", share: "പങ്കുവെക്കുക", sharedBy: "കേരള കലണ്ടർ ഉപയോഗിച്ച് പങ്കുവെച്ചത്", pasteCaption: "അടിക്കുറിപ്പ് കോപ്പി ചെയ്തു. വേണമെങ്കിൽ ഒട്ടിക്കൂ.", shareFail: "ചിത്രം ഉണ്ടാക്കാനായില്ല.", tapAgain: "ചിത്രം തയ്യാർ. പങ്കുവെക്കാൻ ഒന്നുകൂടി അമർത്തൂ.", locFail: "സ്ഥലം കിട്ടിയില്ല. ലൊക്കേഷൻ അനുമതി നൽകുക, അല്ലെങ്കിൽ പട്ടണം തിരഞ്ഞെടുക്കുക.", locAbroad: "സമയങ്ങൾ ഇന്ത്യൻ സമയത്തിലാണ്, അതിനാൽ ഇന്ത്യയ്ക്ക് പുറത്ത് ലൊക്കേഷൻ ഉപയോഗിക്കാനാവില്ല.", report: "തെറ്റായ തീയതി കണ്ടോ? അറിയിക്കുക", fixedT: "2028: സ്ഥിരം തീയതികൾ", pending: "2028-ലെ സർക്കാർ അവധി പട്ടിക വന്നിട്ടില്ല. സ്ഥിരം തീയതിയുള്ള അവധികൾ മാത്രമാണ് കാണിക്കുന്നത്.", mlApprox: "മലയാളം തീയതി ഏകദേശം", insT: "ഫോണിൽ ആപ്പ് പോലെ വെക്കാം", insS: "പരസ്യമില്ല. ഇന്റർനെറ്റ് ഇല്ലാതെയും തുറക്കും.", insB: "ഇൻസ്റ്റാൾ ചെയ്യുക", insIos: "Safari-യിൽ <b>Share</b> ബട്ടൺ അമർത്തി <b>Add to Home Screen</b> തിരഞ്ഞെടുക്കുക.", insMenu: "Chrome മെനു <b>⋮</b> തുറന്ന് <b>Add to Home screen</b> അമർത്തുക.", copy: "കോപ്പി", copied: "കോപ്പി ചെയ്തു",
    check: (d, n) => `കലണ്ടറിൽ <strong>${d}</strong> തുറക്കുക. <strong>${n}</strong> കാണണം. രണ്ടു തവണ കണ്ടാൽ, ഫയലും ഇംപോർട്ട് ചെയ്തിട്ടുണ്ടോ എന്ന് നോക്കുക.`,
    once: "ഒരു തവണത്തേക്ക് മാത്രം മതിയോ?", onceA: "2027 ഫയൽ ഡൗൺലോഡ് (.ics)", onceN: "ഇതിൽ തിരുത്തലുകൾ വരില്ല." },
  en: { mark: "Kerala <span>Calendar</span>", month: "Month", today: "Today", hol: "Holidays", prev: "Previous month", next: "Next month",
    star: "Star", tithi: "Tithi", rise: "Sunrise", set: "Sunset", rahu: "Rahu Kalam", kollam: "Kollam era",
    yesterday: "Yesterday", tomorrow: "Tomorrow", backToday: "Today", nextHol: "Next holiday", inDays: (n) => n === 1 ? "tomorrow" : `in ${n} days`,
    legend: "<b>Red</b> = government offices closed", swipe: "Swipe left for the next day",
    listTitle: "2027 public holidays", listSub: (n) => `Government offices · ${n} days`, tipsTitle: "Long breaks for a little leave",
    tipsSub: "Counts Sundays and second Saturdays. Check with your office.", days: "days", leave: "Leave", noLeave: "No leave needed",
    moon: "* Depends on the moon; the date may change.", out: "No data for this date", closed: "Holiday",
    sub: "More", second: "Second calendar", town: "Town", approx: "Dates are confirmed when Kerala's Qazis announce the crescent. Until then they can move by a day.", approxShort: "estimate",
    srcQazi: "As announced by Kerala Qazis", srcGovt: "Checked against the Kerala holiday list", srcCalc: "Estimate until the moon is sighted",
    fromMaghrib: (tm, d) => `From Maghrib (${tm}): ${d}`,
    yama: "Yamagandam", gulika: "Gulika", prayer: "Prayer times",
    ctaT: "Get these holidays in your phone calendar", ctaS: "Subscribe once and new dates arrive by themselves",
    subT: "Holidays in your phone calendar", subP: "Subscribe once. Corrections and next year's dates arrive by themselves.",
    more: "Other calendars (bank, restricted)", adding: "Adding", s2: "Which calendar app?", s3: "Check it worked",
    gsteps: "Adding to Google Calendar:", close: "Close", upT: "Update available", upS: "Update to get the latest dates and fixes.", upB: "Update", find: "Search", findHint: "Ask: is tomorrow a holiday?", findNone: "Nothing found. Type a holiday, a date or a month.", upcoming: "Coming holidays", office: "Office", bankS2: "Bank", isOpen: "open", isClosed: "closed", bankOnly: "Banks only", bankOpen: "Banks open", daysAgo: (n) => `${n} days ago`, todayW: "today", tools: "Tools", longW: "Long weekends", bankH: "Bank holidays", convert: "Malayalam date converter", birth: "Birth star finder", about: "About", aboutText: "Free, with no ads and no account.", source: "Open source (MIT) · GitHub", reportShort: "Report a mistake", coffee: "Buy me a coffee", fbTitle: "Feedback or a mistake", fbMessage: "What would you like to tell us?", fbEmail: "Email (optional)", fbSend: "Send", fbSending: "Sending…", fbThanks: "Got it. Thank you!", fbFail: "Could not send. Check your connection and try again.", fbNote: "Your message is emailed to us through Web3Forms.", open: "Open →", share: "Share", sharedBy: "Shared using Kerala Calendar", pasteCaption: "Caption copied. Paste it with the picture.", shareFail: "Could not make the picture.", tapAgain: "Picture ready. Tap share once more.", locFail: "Could not get your location. Allow location access or pick a town.", locAbroad: "Times are in Indian Standard Time, so location works only in India.", report: "Seen a wrong date? Report it", fixedT: "2028 fixed dates", pending: "The 2028 government holiday list is not out. Only holidays with a fixed date are shown.", mlApprox: "Malayalam date is an estimate", insT: "Keep it on your phone like an app", insS: "No ads. Opens without internet.", insB: "Install", insIos: "In Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.", insMenu: "Open the Chrome menu <b>⋮</b>, then tap <b>Add to Home screen</b>.", copy: "Copy", copied: "Copied",
    check: (d, n) => `Open <strong>${d}</strong> in your calendar. You should see <strong>${n}</strong>. If it appears twice, check you didn't also import the file.`,
    once: "Only want 2027?", onceA: "Download a one-time copy (.ics)", onceN: "It won't receive corrections." },
};
const FEEDS = [
  { key: "holidays", en: ["Public holidays", "Only the named holidays the government declares."], ml: ["പൊതു അവധികൾ", "സർക്കാർ പ്രഖ്യാപിച്ച പേരുള്ള അവധികൾ മാത്രം."], check: "2027-01-26" },
  { key: "bank", en: ["Bank holidays", "Days Kerala banks close, including second and fourth Saturdays."], ml: ["ബാങ്ക് അവധി", "കേരളത്തിലെ ബാങ്കുകൾ അടയ്ക്കുന്ന ദിവസങ്ങൾ, രണ്ടും നാലും ശനി ഉൾപ്പെടെ."], check: "2027-01-26" },
  { key: "restricted", en: ["Restricted holidays", "Only for employees of certain communities."], ml: ["നിയന്ത്രിത അവധി", "ചില സമുദായങ്ങളിലെ ജീവനക്കാർക്ക് മാത്രം."], check: "2027-03-04", name: { en: "Ayya Vaikunda Swami Jayanthi", ml: "അയ്യാ വൈകുണ്ഠ സ്വാമികളുടെ ജന്മദിനം" } },
];
const BASE = "https://arsxd.github.io/kerala-calendar/";
// Where "Report a wrong date" goes.
const REPORT = "https://github.com/arsxd/kerala-calendar/issues/new";
const feedUrl = (k) => BASE + (k === "holidays" ? "kerala.ics" : "feeds/" + k + ".ics");
const native = Capacitor.isNativePlatform();
const store = {
  get(k) { try { return localStorage.getItem("kerala." + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem("kerala." + k, v); } catch { /* private mode */ } },
};
const platform = () => {
  const ua = navigator.userAgent;
  if (native || /Android/i.test(ua)) return "android";
  if (/iPhone|iPad|Macintosh/i.test(ua) && "ontouchend" in document) return "ios";
  return "desktop";
};
let P, S, data, listed, installPrompt;
const installed = () => native || matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const clampMonth = (iso) => { const d = iso < FIRST ? FIRST : iso > LAST ? LAST : iso; return [P.year(d), P.mon(d)]; };
const $ = (s) => document.querySelector(s);
const t = () => L[S.lang];
const W = (i) => (S.lang === "ml" ? P.weekMl : P.weekEn)[i];
const M = (i) => (S.lang === "ml" ? P.monthMl : P.monthEn)[i];

function render(anim) {
  document.documentElement.lang = S.lang;
  document.title = S.lang === "ml" ? "കേരള കലണ്ടർ" : "Kerala Calendar";
  $("#mark").innerHTML = t().mark;
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === S.lang));
  $("#tabs").innerHTML = [["month", "grid"], ["today", "sun"], ["hol", "list"], ["sub", "more"]]
    .map(([k, i]) => `<button data-tab="${k}" ${S.tab === k ? 'aria-current="page"' : ""}>${P.icon(i)}${t()[k]}</button>`).join("");
  $("#view").innerHTML = `<h1 class="sr">Kerala Calendar</h1>` + (S.tool ? tool() : { month, today, hol, sub, search: find }[S.tab]());
  // Once a popup is closed, its offer stays at the end of the main screens.
  if (["month", "today", "hol"].includes(S.tab)) {
    if (update && update === skippedUpdate) $("#view").insertAdjacentHTML("beforeend", updateCard());
    if (store.get("install") === "dismissed") $("#view").insertAdjacentHTML("beforeend", installCard());
  }
  $("#find").innerHTML = P.icon("search");
  // The Android app's web view cannot share files yet.
  $("#share").innerHTML = P.icon("share");
  // Not on the form tools: a picture of them could carry a date of birth.
  $("#share").hidden = native || (S.tab === "sub" && !["long", "bank", "prayer"].includes(S.tool));
  $("#share").setAttribute("aria-label", t().share);
  $("#find").setAttribute("aria-label", t().find);
  rememberQuery();
  // The Subscribe screen already carries the card.
  $("#pop").innerHTML = update && update !== skippedUpdate ? updatePopup() : S.tab === "sub" || S.tab === "search" ? "" : installPopup();
  document.body.classList.toggle("has-popup", Boolean($("#pop").firstChild));
  if (S.tab === "today") wireLeaf(anim);
  if (anim === "push") $(".tool")?.classList.add("enter");
}

function tool() {
  return toolScreen(P, S, { bankList: data.bankList, prayers, today: P.inRange(P.today) ? P.today : FIRST });
}

function calSwitch() {
  return `<div class="calsw" role="radiogroup" aria-label="${t().second}">${Object.keys(P.calendars).map((c) => `<button role="radio" data-cal="${c}" aria-checked="${S.cal === c}">${P.calendars[c].short[S.lang]}</button>`).join("")}</div>`;
}

function month() {
  const [y, m] = S.ym;
  const cells = P.weeks(y, m);
  const days = cells.filter(Boolean);
  const first = P.alt(days[0], S.cal, S.lang), last = P.alt(days.at(-1), S.cal, S.lang);
  const kollam = `${first.month === last.month ? first.month : `${first.month} – ${last.month}`} ${last.year}`;
  const notes = days.filter((d) => P.hol(d) || P.secondSat(d)).map((d) =>
    `<li class="${P.hol(d) ? "" : "reg"}"><time>${String(P.dom(d)).padStart(2, "0")}</time><span>${P.esc(P.closedReason(d, S.lang))}${P.hol(d)?.moon ? " *" : ""}</span></li>`).join("");
  const grid = cells.map((d) => {
    if (!d) return `<span class="cell empty"></span>`;
    const a = P.day(d), off = P.officeClosed(d), h = P.hol(d);
    const x = P.alt(d, S.cal, S.lang);
    const ml = x.day === 1 ? `<small class="m1">${x.month}</small>` : `<small>${x.day}</small>`;
    return `<button class="cell ${off ? "off" : ""} ${h ? "hol" : ""} ${d === P.today ? "today" : ""}" data-day="${d}"
      aria-label="${P.long(d, S.lang)}, ${x.month} ${x.day}${a ? `, ${P.star(a.star, S.lang)}` : ""}${off ? `, ${P.esc(P.closedReason(d, S.lang))}` : ""}">
      <b>${P.dom(d)}</b>${ml}${S.cal === "hijri" ? "" : `<i>${a ? P.star(a.star, S.lang) : ""}</i>`}</button>`;
  }).join("");
  const canPrev = !(y === 2026 && m === 11), canNext = !(y === 2028 && m === 11);
  return `<section>
    <div class="mhead">
      <button class="nav" data-move="-1" aria-label="${t().prev}" ${canPrev ? "" : "disabled"}>${P.icon("left", 26)}</button>
      <h2 class="mt">${M(m)} <span class="y">${y}</span></h2>
      <button class="nav" data-move="1" aria-label="${t().next}" ${canNext ? "" : "disabled"}>${P.icon("right", 26)}</button>
    </div>
    <p class="kollam">${kollam}</p>
    ${calSwitch()}
    ${S.cal === "hijri" && days.some((d) => { const x = P.alt(d, "hijri", S.lang); return P.shift(d, 1 - x.day) > P.today; }) ? `<p class="approx">${t().approx}</p>` : ""}
    <div class="wk" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<span>${P.wShort(i, S.lang)}</span>`).join("")}</div>
    <div class="grid">${grid}</div>
    <ul class="notes">${notes}</ul>
    ${y === 2028 ? `<p class="pending">${t().pending}</p>` : ""}
    <p class="legend">${t().legend}</p>
    ${cta()}
  </section>`;
}

function leafHTML(iso, cls) {
  const a = P.day(iso);
    const off = P.officeClosed(iso), reason = P.closedReason(iso, S.lang);
  return `<article class="leaf ${cls} ${off ? "off" : ""} ${S.cal === "hijri" ? "hj" : ""}" ${cls === "top" ? 'id="leaf" aria-live="polite"' : 'aria-hidden="true" inert'}>
    <p class="wd">${W(P.wd(iso))}</p>
    <p class="big">${P.dom(iso)}</p>
    <p class="gm">${M(P.mon(iso))} ${P.year(iso)}</p>
    ${off ? `<p class="stamp">${t().closed} · ${P.esc(reason)}</p>` : ""}
    ${S.cal === "hijri" ? prayers(iso, a, true) : ""}
    <hr class="perf" />
    ${dateBlock(iso, a)}
    <dl class="facts"><div><dt>${t().rise}</dt><dd>${P.time(a.sunrise, S.lang)}</dd></div><div><dt>${t().set}</dt><dd>${P.time(a.sunset, S.lang)}</dd></div></dl>
    ${S.cal === "hijri" ? "" : panchang(a) + prayers(iso, a, false)}
    ${P.year(iso) === 2028 ? `<p class="pending">${t().pending}</p>` : ""}
  </article>`;
}

function dateBlock(iso, a) {
  const x = P.alt(iso, S.cal, S.lang), c = P.calendars[S.cal];
  const others = Object.keys(P.calendars).filter((k) => k !== S.cal).map((k) => { const y = P.alt(iso, k, S.lang); return `${P.calendars[k].short[S.lang]} ${y.month} ${y.day}`; }).join(" · ");
  let extra = "";
  if (S.cal === "hijri") {
    const n = P.alt(P.shift(iso, 1), "hijri", S.lang);
    extra = `<p class="maghrib">${t().fromMaghrib(P.time(a.prayer.Maghrib, S.lang), `${n.month} ${n.day}`)}</p>${badge(x, iso)}`;
  }
  if (x.approx) extra = `<span class="src">${t().mlApprox}</span>`;
  return `<p class="mlbig">${x.month} ${x.day}</p><p class="mlyr">${c[S.lang]} ${x.year}</p>${extra}<p class="others">${others}</p>`;
}
// Announced months are confirmed; only months that haven't started are estimates.
function badge(x, iso) {
  if (x.source === "qazi") return `<span class="src ok">${t().srcQazi}</span>`;
  if (P.shift(iso, 1 - x.day) <= P.today) return "";
  return `<span class="src">${x.source === "govt" ? t().srcGovt : t().srcCalc}</span>`;
}
function panchang(a) {
  const k = P.kalams(a), r = (v) => P.range(v, S.lang);
  return `<dl class="facts"><div><dt>${t().star}</dt><dd>${P.star(a.star, S.lang)}</dd></div><div><dt>${t().tithi}</dt><dd>${P.tithi(a, S.lang)}</dd></div></dl>
    <dl class="kal"><div class="rahu"><dt>${t().rahu}</dt><dd>${r(k.rahu)}</dd></div><div><dt>${t().yama}</dt><dd>${r(k.yama)}</dd></div><div><dt>${t().gulika}</dt><dd>${r(k.gulika)}</dd></div></dl>`;
}
const toMin = (s) => { const [, h, m, ap] = s.match(/(\d+):(\d+)\s*(AM|PM)/); return (+h % 12 + (ap === "PM" ? 12 : 0)) * 60 + +m; };
function prayers(iso, a, first) {
  const live = iso === P.today, now = P.nowMinutes();
  let nx = live ? Object.entries(a.prayer).find(([, v]) => toMin(v) > now)?.[0] : null;
  // After Isha the next prayer is tomorrow's Fajr.
  const tmr = live && !nx ? P.day(P.shift(iso, 1)) : null;
  if (tmr) nx = "Fajr";
  return `<section class="pray ${first ? "first" : ""}"><h3>${t().prayer}<select class="town" aria-label="${t().town}">${["here", ...Object.keys(towns)].map((n) => `<option value="${n}" ${n === P.townName ? "selected" : ""}>${P.town(S.lang, n)}</option>`).join("")}</select></h3>${S.locError ? `<p class="pending" role="alert">${t()[S.locError]}</p>` : ""}<dl>${Object.entries(a.prayer).map(([k, v]) => {
    const cls = k === nx ? "nx" : live && !tmr && toMin(v) <= now ? "past" : "";
    const tm = tmr && k === "Fajr" ? tmr.prayer.Fajr : v;
    return `<div class="${cls}" ${k === nx ? 'aria-current="true"' : ""}><dt>${S.lang === "ml" ? P.prayerMl[k] : k}</dt><dd>${tm.replace(/ [AP]M/, "")}</dd></div>`; }).join("")}</dl></section>`;
}

function today() {
  const nh = P.nextHoliday(S.sel), n = nh && P.daysUntil(S.sel, nh.date);
  return `<div class="pad-sw">${calSwitch()}</div><section class="pad">
    <div class="binding" aria-hidden="true"><span></span><span></span></div>
    <div class="stack">${leafHTML(P.shift(S.sel, 1), "under")}${leafHTML(S.sel, "top")}</div>
    <p class="hint">${t().swipe}</p>
    <div class="leafnav">
      <button data-step="-1" ${P.inRange(P.shift(S.sel, -1)) ? "" : "disabled"}>${P.icon("left")}${t().yesterday}</button>
      <button class="now" data-goto="${P.today}" ${S.sel === P.today ? "disabled" : ""}>${t().backToday}</button>
      <button data-step="1" ${P.inRange(P.shift(S.sel, 1)) ? "" : "disabled"}>${t().tomorrow}${P.icon("right")}</button>
    </div>
    ${reportLink(S.sel)}
    ${nh ? `<button class="next" data-goto="${nh.date}"><span><small>${t().nextHol}</small><strong>${P.esc(P.holName(nh, S.lang))}</strong></span><em>${P.short(nh.date, S.lang)} · ${t().inDays(n)}</em></button>` : ""}
  </section>`;
}

function hol() {
  // One list: the few days where banks and government offices differ carry a label.
  const list = P.holidays.filter((h) => h.date.startsWith("2027"));
  const bankOnly = listed.bankList.filter((b) => !list.some((h) => h.date === b.date)).map((b) => ({ ...b, bankOnly: true }));
  let cur = -1, out = "";
  for (const h of [...list, ...bankOnly].sort((x, y) => x.date.localeCompare(y.date))) {
    const m = P.mon(h.date);
    if (m !== cur) { out += `<h2 class="${S.lang === "ml" ? "ml" : ""}">${M(m)}</h2>`; cur = m; }
    const tag = h.bankOnly ? `<em class="tag shut">${t().bankOnly}</em>` : P.bankClosed(h.date) ? "" : `<em class="tag">${t().bankOpen}</em>`;
    out += `<button class="row ${h.date < P.today ? "past" : ""}" data-goto="${h.date}">
      <time>${String(P.dom(h.date)).padStart(2, "0")}</time><span class="w">${S.lang === "en" ? P.wShort(P.wd(h.date), "en") : W(P.wd(h.date))}</span>
      <span class="n">${P.esc(P.holName(h, S.lang))}${h.moon ? " *" : ""} ${tag}</span></button>`;
  }
  const later = P.holidays
    .filter((h) => h.fixed)
    .map((h) => `<button class="row" data-goto="${h.date}"><time>${String(P.dom(h.date)).padStart(2, "0")}</time><span class="w">${P.short(h.date, S.lang).replace(/^\d+ /, "")}</span><span class="n">${P.esc(P.holName(h, S.lang))}</span></button>`)
    .join("");
  const tips = listed.breaks.map((b) => {
    const leave = b.leave.length ? `${t().leave}: ${b.leave.map((d) => `${W(P.wd(d))} ${P.short(d, S.lang)}`).join(", ")}` : t().noLeave;
    return `<div class="tip"><b>${P.short(b.from, S.lang)} – ${P.short(b.to, S.lang)}</b><span class="d">${b.days}<small>${t().days}</small></span><span>${leave}</span></div>`;
  }).join("");
  return `<section class="list">
    <h2 class="ht">${t().listTitle}</h2><p class="sub">${t().listSub(list.length)}</p>
    ${cta()}
    ${out}
    <p class="foot">${t().moon}</p>
    <h2 class="${S.lang === "ml" ? "ml" : ""}" id="y2028">${t().fixedT}</h2>
    <p class="pending">${t().pending}</p>
    ${later}
    ${reportLink()}
    <div class="tips"><h2 class="${S.lang === "ml" ? "ml" : ""}">${t().tipsTitle}</h2><p>${t().tipsSub}</p>${tips}</div>
  </section>`;
}

const shortMl = ["ജനു", "ഫെബ്രു", "മാർ", "ഏപ്രി", "മേയ്", "ജൂൺ", "ജൂലൈ", "ഓഗ", "സെപ്", "ഒക്ടോ", "നവം", "ഡിസം"];
function result(r) {
  const n = P.daysUntil(P.today, r.iso), m = P.alt(r.iso, "malayalam", S.lang);
  const when = n === 0 ? t().todayW : n > 0 ? t().inDays(n) : t().daysAgo(-n);
  const name = r[S.lang] || r.en;
  // Before the government list is out, only closures are certain.
  const tag = (label, closed) => !closed && P.year(r.iso) === 2028 ? "" : `<span class="tag ${closed ? "shut" : ""}">${label} ${closed ? t().isClosed : t().isOpen}</span>`;
  return `<button class="hit" data-goto="${r.iso}">
    <span class="d"><b>${P.dom(r.iso)}</b><small>${S.lang === "ml" ? shortMl[P.mon(r.iso)] : M(P.mon(r.iso)).slice(0, 3)}</small></span>
    <span class="n"><strong>${P.esc(name)}</strong><small>${W(P.wd(r.iso))} · ${m.month} ${m.day} · ${when}</small>
    <span class="tags">${r.kind === "bank" ? `<span class="tag shut">${t().bankOnly}</span>` : ""}${tag(t().office, P.officeClosed(r.iso))}${tag(t().bankS2, P.bankClosed(r.iso))}</span></span></button>`;
}

const examples = {
  ml: ["നാളെ അവധിയുണ്ടോ?", "അടുത്ത ബാങ്ക് അവധി", "ഓണം എന്നാണ്?", "സെപ്റ്റംബർ അവധികൾ", "നീണ്ട അവധി", "അസ്ർ സമയം"],
  en: ["Is tomorrow a holiday?", "Next bank holiday", "Days until Christmas", "Holidays in September", "Long weekends", "Asr time Kozhikode"],
};

function answerCard(a) {
  const lines = a.lines.map((l) => `<span>${P.esc(l[S.lang])}</span>`).join("");
  const body = `<strong>${P.esc(a.head[S.lang])}</strong>${lines}`;
  if (a.tool) return `<button class="answer-card" data-tool="${a.tool}">${body}<em>${t().open}</em></button>`;
  return a.iso ? `<button class="answer-card" data-goto="${a.iso}">${body}<em>${t().open}</em></button>` : `<div class="answer-card">${body}</div>`;
}

function results() {
  if (!S.q.trim()) {
    const next = data.holidays.filter((h) => h.date >= P.today).slice(0, 4);
    return `<div class="chips">${examples[S.lang].map((q) => `<button data-ask="${P.esc(q)}">${P.esc(q)}</button>`).join("")}</div>
      <h3>${t().upcoming}</h3>${next.map((h) => result({ iso: h.date, en: h.en, ml: h.ml || h.en })).join("")}`;
  }
  const { answer, results: found } = ask(P, data, S.q);
  if (!answer && !found.length) return `<p class="none">${t().findNone}</p>`;
  return (answer ? answerCard(answer) : "") + found.map(result).join("");
}

// Keep the question in the address, so it can be bookmarked or sent to someone.
function rememberQuery() {
  const query = S.tool ? "?tool=" + S.tool : S.tab === "search" && S.q.trim() ? "?q=" + encodeURIComponent(S.q.trim()) : "";
  history.replaceState(history.state, "", query || location.pathname);
}

function find() {
  return `<section class="search">
    <div class="box">${P.icon("search", 20)}<input id="q" type="search" enterkeyhint="search" autocomplete="off" aria-label="${t().find}" placeholder="${t().findHint}" value="${P.esc(S.q)}" /></div>
    <div id="results" aria-live="polite">${results()}</div>
  </section>`;
}

function reportLink(iso) {
  const q = new URLSearchParams({ title: `Wrong date${iso ? ": " + iso : ""}`, body: "What is shown:\n\nWhat it should be:\n\nSource (if any):\n" });
  return FEEDBACK_KEY
    ? `<p class="report"><button data-report="${iso || ""}">${t().report}</button></p>`
    : `<p class="report"><a href="${REPORT}?${P.esc(q.toString())}" target="_blank" rel="noopener">${t().report}</a></p>`;
}

let update = "", skippedUpdate = "";
let readyPicture; // kept when the browser asks for a second tap

function share() {
  const words = {
    name: S.lang === "ml" ? "കേരള കലണ്ടർ" : "Kerala Calendar",
    sharedBy: t().sharedBy,
    title: S.tab === "search" ? S.q.trim() : "",
  };
  const ready = readyPicture?.of === location.href + S.tab + S.tool + S.sel + S.lang + S.cal ? readyPicture.file : null;
  const key = location.href + S.tab + S.tool + S.sel + S.lang + S.cal;
  shareView($("#view"), words, ready).then(({ status, file }) => {
    readyPicture = file ? { file, of: key } : null;
    if (status === "paste") toast(t().pasteCaption);
    if (status === "again") toast(t().tapAgain);
  }, () => toast(t().shareFail));
}

function toast(message) {
  const el = Object.assign(document.createElement("p"), { className: "toast", textContent: message });
  el.setAttribute("role", "status");
  document.body.append(el);
  setTimeout(() => el.remove(), 5000);
}

function cta() {
  return `<button class="cta" data-tab="sub"><b>${t().ctaT}</b>${P.icon("right", 26)}<span>${t().ctaS}</span></button>`;
}

// Chrome offers a real install prompt; iPhone and the rest need the menu steps.
// Tools, project links and support, below the subscription steps.
function moreLinks() {
  const names = { long: t().longW, bank: t().bankH, convert: t().convert, star: t().birth, prayer: t().prayer };
  const link = (href, name) => `<a href="${href}" target="_blank" rel="noopener"><span>${name}</span>${P.icon("right", 18)}</a>`;
  return `<section class="links">
    <h2>${t().tools}</h2>
    ${TOOLS.map((k) => `<button data-tool="${k}"><span>${names[k]}</span>${P.icon("right", 18)}</button>`).join("")}
    <h2>${t().about}</h2>
    <p>${t().aboutText}</p>
    <div class="project">
      <a href="${SOURCE}" target="_blank" rel="noopener">${GITHUB_MARK}<span>GitHub</span></a>
      ${native ? "" : `<a href="${SUPPORT}" target="_blank" rel="noopener">${CUP}<span>${t().coffee}</span></a>`}
    </div>
    ${FEEDBACK_KEY ? feedbackForm() : link(REPORT, t().reportShort)}
  </section>`;
}

const GITHUB_MARK = `<svg viewBox="0 0 16 16" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>`;
const CUP = `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3"/></svg>`;

function feedbackForm() {
  if (S.sent) return `<h2 id="feedback">${t().fbTitle}</h2><p class="pending" role="status">${t().fbThanks}</p>`;
  return `<h2 id="feedback">${t().fbTitle}</h2>
    <form class="feedback">
      <label for="fb-message">${t().fbMessage}</label>
      <textarea id="fb-message" name="message" rows="4" required maxlength="2000">${P.esc(S.draft.message)}</textarea>
      <label for="fb-email">${t().fbEmail}</label>
      <input id="fb-email" name="email" type="email" autocomplete="email" value="${P.esc(S.draft.email)}" />
      <input type="checkbox" name="trap" tabindex="-1" autocomplete="off" hidden />
      ${S.fbError ? `<p class="pending" role="alert">${t().fbFail}</p>` : ""}
      <button type="submit" ${S.sending ? "disabled" : ""}>${S.sending ? t().fbSending : t().fbSend}</button>
      <p>${t().fbNote}</p>
    </form>`;
}

async function onFeedback(e) {
  if (!e.target.matches(".feedback")) return;
  e.preventDefault();
  const form = new FormData(e.target);
  S.sending = true; S.fbError = false; render();
  const sent = await sendFeedback({ message: form.get("message"), email: form.get("email"), trap: form.get("trap"), about: S.draft.about }).catch(() => false);
  S.sending = false; S.sent = sent; S.fbError = !sent;
  if (sent) S.draft = { message: "", email: "", about: "" };
  render();
}

function installCard() {
  if (installed()) return "";
  if (!installPrompt && S.plat === "desktop") return "";
  return `<section class="install"><img src="${document.querySelector('link[rel="icon"]').getAttribute("href")}" alt="" width="52" height="52" /><div><b>${t().insT}</b><span>${t().insS}</span></div>
    ${installPrompt ? `<button data-install>${t().insB}</button>` : `<p>${S.plat === "ios" ? t().insIos : t().insMenu}</p>`}</section>`;
}

// Shown on open until the visitor closes it or installs.
function installPopup() {
  const card = store.get("install") === "dismissed" ? "" : installCard();
  return card && `<div class="popup" role="dialog" aria-label="${t().insT}">${card}<button class="close" data-dismiss aria-label="${t().close}">${P.icon("x", 20)}</button></div>`;
}

function updateCard() {
  return `<section class="install update"><div><b>${t().upT}</b><span>${t().upS}</span></div>
    <button data-update>${t().upB}</button></section>`;
}

function updatePopup() {
  return `<div class="popup" role="alertdialog" aria-label="${t().upT}">${updateCard()}<button class="close" data-later aria-label="${t().close}">${P.icon("x", 20)}</button></div>`;
}

// The installed app can stay open for days: look for a new build now and then.
async function checkForUpdate(running) {
  const latest = await newerBuild(running);
  if (latest && latest !== update) {
    update = latest;
    if (!document.activeElement?.matches("select, input, textarea")) render();
  }
}

function sub() {
  const f = FEEDS.find((x) => x.key === S.feed), url = feedUrl(f.key), webcal = url.replace("https:", "webcal:");
  const name = encodeURIComponent("Kerala · " + f.en[0]), enc = encodeURIComponent(webcal);
  const apps = {
    google: [S.lang === "ml" ? "Google Calendar" : "Google Calendar", S.lang === "ml" ? "ആൻഡ്രോയിഡ് ഫോണുകൾ, ജിമെയിൽ" : "Android phones, Gmail", "https://calendar.google.com/calendar/r?cid=" + enc],
    apple: ["Apple Calendar", S.lang === "ml" ? "ഐഫോൺ, ഐപാഡ്, മാക്" : "iPhone, iPad and Mac", webcal],
    outlook: ["Outlook.com", S.lang === "ml" ? "വ്യക്തിപരമായ അക്കൗണ്ട്" : "Personal account", "https://outlook.live.com/calendar/0/addfromweb?name=" + name + "&url=" + enc],
    office: ["Microsoft 365", S.lang === "ml" ? "ജോലി / സ്കൂൾ അക്കൗണ്ട്" : "Work or school", "https://outlook.office.com/calendar/0/addfromweb?name=" + name + "&url=" + enc],
  };
  const order = S.plat === "ios" ? ["apple", "google", "outlook", "office"] : S.plat === "android" ? ["google", "outlook", "office"] : ["google", "apple", "outlook", "office"];
  const steps = S.lang === "ml"
    ? ["മുകളിലെ <b>Google Calendar</b> അമർത്തി <b>Add</b> കൊടുക്കുക.", "പേജ് തുറക്കുന്നില്ലെങ്കിലോ ആവർത്തിച്ച് റീഡയറക്ട് ചെയ്യുന്നെങ്കിലോ, കമ്പ്യൂട്ടറിൽ <a href=\"https://calendar.google.com/calendar/r/settings/addbyurl\" target=\"_blank\" rel=\"noopener\"><b>From URL</b></a> തുറന്ന് താഴെയുള്ള ലിങ്ക് ഒട്ടിക്കുക. (ബട്ടൺ അമർത്തുമ്പോൾ ലിങ്ക് കോപ്പിയാകും.)", "ഫോണിലെ Google Calendar-ൽ ☰ തുറന്ന് <b>Kerala</b> കലണ്ടർ ടിക്ക് ചെയ്യുക."]
    : ["Tap <b>Google Calendar</b> above and choose <b>Add</b>.", "If the page doesn't open or keeps redirecting, open <a href=\"https://calendar.google.com/calendar/r/settings/addbyurl\" target=\"_blank\" rel=\"noopener\"><b>From URL</b></a> on a computer and paste the link below. (Tapping the button copies it.)", "In Google Calendar on your phone, open ☰ and tick the <b>Kerala</b> calendar."];
  const checkName = f.name ? f.name[S.lang] : (S.lang === "ml" ? "റിപ്പബ്ലിക് ദിനം" : "Republic Day");
  return `<section class="subs">
    <h2 class="ht">${t().subT}</h2><p>${t().subP}</p>
    ${f.key === "holidays" ? "" : `<p class="adding">${t().adding}: <b>${f[S.lang][0]}</b></p>`}
    <h2><i>1</i>${t().s2}</h2>
    <div class="apps">${order.map((k, i) => `<a class="app-link ${i === 0 ? "first" : ""}" data-app="${k}" href="${P.esc(apps[k][2])}" target="_blank" rel="noopener"><span class="ic"><img src="assets/${k}.svg" alt="" width="34" height="34" /></span><span><b>${apps[k][0]}</b><small>${apps[k][1]}</small></span>${P.icon("right")}</a>`).join("")}</div>
    <p class="stepsT">${t().gsteps}</p><ol class="steps">${steps.map((x) => `<li>${x}</li>`).join("")}</ol>
    <div class="copy"><code>${url}</code><button data-copy>${P.icon(S.copied ? "check" : "copy", 18)}${S.copied ? t().copied : t().copy}</button></div>
    <h2><i>2</i>${t().s3}</h2>
    <p class="check">${t().check(P.long(f.check, S.lang), checkName)}</p>
    <p class="once">${t().once} <a href="${BASE}2027/${f.key}.ics" download>${t().onceA}</a>. ${t().onceN}</p>
    <details class="more" ${f.key === "holidays" ? "" : "open"}><summary>${t().more}</summary>
      <div class="feeds" role="radiogroup" aria-label="${t().more}">${FEEDS.map((x) => `<button class="feed" role="radio" data-feed="${x.key}" aria-checked="${x.key === S.feed}"><b>${x[S.lang][0]}</b><span>${x[S.lang][1]}</span></button>`).join("")}</div>
    </details>
    ${update && update === skippedUpdate ? updateCard() : ""}
    ${installCard()}
    ${moreLinks()}
  </section>`;
}

function step(n) {
  const next = P.shift(S.sel, n);
  if (!P.inRange(next)) return;
  const leaf = $("#leaf");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (n > 0 && leaf && !reduce) {
    leaf.classList.add("tearing");
    leaf.addEventListener("animationend", () => { S.sel = next; render(); }, { once: true });
  } else { S.sel = next; render(n < 0 && !reduce ? "drop" : ""); }
}

function wireLeaf(anim) {
  const leaf = $("#leaf");
  if (!leaf) return;
  if (anim) leaf.classList.add(anim);
  let x0 = null;
  leaf.addEventListener("pointerdown", (e) => { x0 = e.clientX; });
  leaf.addEventListener("pointerup", (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (dx < -50) step(1); else if (dx > 50) step(-1);
  });
}

function go(tab, tool = "") {
  if (tab !== S.tab || tool !== S.tool) {
    // Remember where this screen was scrolled, for the way back.
    history.replaceState({ ...history.state, y: scrollY }, "");
    history.pushState({ tab, tool, pushed: true }, "");
  }
  S.tab = tab;
  S.tool = tool;
}

// Prayer and daily timings for where the visitor is. The position stays on this device.
function locate(quiet) {
  const fail = (key) => { if (!quiet) { S.locError = key; render(); } };
  // All times are shown in Indian Standard Time.
  if (!/Asia\/(Kolkata|Calcutta)/.test(Intl.DateTimeFormat().resolvedOptions().timeZone)) return fail("locAbroad");
  if (!navigator.geolocation) return fail("locFail");
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      const point = P.setHere(coords.latitude, coords.longitude);
      store.set("here", point.join(","));
      store.set("town", "here");
      S.locError = "";
      render();
    },
    () => fail("locFail"),
    { maximumAge: 3600000, timeout: 10000 },
  );
}

function onClick(e) {
  // The one-tap link can redirect in a loop for some accounts: keep the address on the clipboard as a fallback.
  if (e.target.closest('[data-app="google"]')) navigator.clipboard?.writeText(feedUrl(S.feed)).catch(() => {});
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.lang) { S.lang = d.lang; store.set("lang", S.lang); render(); }
  else if (d.cal) { S.cal = d.cal; store.set("cal", S.cal); render(); }
  else if (d.feed) { S.feed = d.feed; S.copied = false; render(); scrollTo(0, 0); }
  else if ("copy" in d) {
    navigator.clipboard?.writeText(feedUrl(S.feed)).then(() => {
      S.copied = true; render();
      setTimeout(() => { S.copied = false; if (S.tab === "sub") render(); }, 2000);
    });
  }
  else if ("install" in d) {
    store.set("install", "dismissed");
    installPrompt.prompt();
    installPrompt.userChoice.finally(() => { installPrompt = null; render(); });
  }
  else if ("dismiss" in d) { store.set("install", "dismissed"); render(); }
  else if (d.ask) { S.q = d.ask; $("#q").value = S.q; $("#results").innerHTML = results(); rememberQuery(); }
  else if (d.share) share();
  else if ("update" in d) location.reload();
  else if ("later" in d) { skippedUpdate = update; render(); }
  else if ("report" in d) {
    S.sent = false;
    S.draft.about = d.report || "holiday list";
    go("sub"); render(); $("#feedback")?.scrollIntoView(); $("#fb-message")?.focus();
  }
  else if (d.tool) { go("sub", d.tool); render("push"); scrollTo(0, 0); }
  else if ("back" in d) {
    if (history.state?.pushed) history.back();
    else { go("sub"); render(); scrollTo(0, 0); }
  }
  else if (d.subscribe) { S.feed = d.subscribe; go("sub"); render(); scrollTo(0, 0); }
  else if (d.pmonth) { let [y, m] = S.pm; m += +d.pmonth; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } S.pm = [y, m]; render(); }
  else if (d.tab) { go(d.tab); render(); scrollTo(0, 0); if (d.tab === "search") $("#q").focus(); }
  else if (d.move) { let [y, m] = S.ym; m += +d.move; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } S.ym = [y, m]; render(); }
  else if (d.day || d.goto) {
    const iso = d.day || d.goto;
    if (!P.inRange(iso)) return;
    S.sel = iso; S.ym = clampMonth(iso); go("today"); render("drop"); scrollTo(0, 0);
  }
  else if (d.step) step(+d.step);
}

// Old links: ?date= ?view=today|list|planner ?month= ?type=bank ?subscribe=1
function fromLink() {
  const q = new URLSearchParams(location.search);
  if (q.get("type") === "bank") S.feed = "bank";
  const view = q.get("view");
  if (view === "today") S.tab = "today";
  if (view === "list" || view === "planner" || q.get("type") === "bank") S.tab = "hol";
  const month = Number(q.get("month"));
  if (month >= 1 && month <= 12) { S.ym = [2027, month - 1]; S.tab = "month"; }
  const day = q.get("date");
  if (/^\d{4}-\d\d-\d\d$/.test(day || "") && P.inRange(day)) { S.sel = day; S.ym = clampMonth(day); S.tab = "today"; }
  if (q.get("subscribe") === "1") S.tab = "sub";
  if (TOOLS.includes(q.get("tool"))) { S.tab = "sub"; S.tool = q.get("tool"); }
  if (q.get("q")) { S.q = q.get("q").slice(0, 100); S.tab = "search"; }
  return view;
}

async function start() {
  const get = async (url, options) => {
    const r = await fetch(url, options);
    if (!r.ok) throw Error(url);
    return r.json();
  };
  // The installed app takes newer dates (such as an announced Hijri month) from the site,
  // and uses its bundled copy when offline or slow.
  const read = (url) => (native ? get(BASE + url, { signal: AbortSignal.timeout(2500), cache: "no-cache" }).catch(() => get(url)) : get(url));
  const [calendar, bank, hijri, extra, next] = await Promise.all(["2027/calendar.json", "2027/bank.json", "data/hijri.json", "data/extra-holidays.json", "2028/calendar.json"].map(read));
  data = fromPublished({ calendar, bank, hijri, extra, next });
  const town = store.get("town");
  P = createCalendar({ ...data, town: towns[town] ? town : undefined });
  const saved = (store.get("here") || "").split(",").map(Number);
  const useHere = town === "here" && saved.length === 2 && saved.every(Number.isFinite);
  if (useHere) P.setHere(...saved);
  listed = { bankList: data.bankList, breaks: P.longBreaks(2027) };
  S = {
    tab: "month", lang: store.get("lang") === "en" ? "en" : "ml",
    sel: P.inRange(P.today) ? P.today : FIRST,
    q: "", tool: "", pm: null, conv: { greg: "", month: "", day: 1 }, birth: { dob: "", tob: "" }, draft: { message: "", email: "", about: "" },
    ym: null, feed: "holidays", plat: platform(), copied: false,
    cal: P.calendars[store.get("cal")] ? store.get("cal") : "malayalam",
  };
  S.ym = clampMonth(S.sel);
  S.pm = S.ym;
  // The converter opens on today's date.
  S.conv.greg = S.sel;
  S.conv.month = P.alt(S.sel, "malayalam", "ml").month;
  S.conv.day = P.alt(S.sel, "malayalam", "ml").day;
  const view = fromLink();
  history.scrollRestoration = "manual";
  history.replaceState({ tab: S.tab, tool: S.tool }, "");
  document.addEventListener("click", onClick);
  document.addEventListener("submit", onFeedback);
  document.addEventListener("input", (e) => { if (e.target.closest(".feedback")) S.draft[e.target.name] = e.target.value; });
  // Typing only redraws the results, so the keyboard stays up.
  const onField = (e) => {
    const form = e.target.closest("[data-form]");
    if (!form) return;
    (form.dataset.form === "star" ? S.birth : S.conv)[e.target.name] = e.target.value;
    for (const [id, html] of Object.entries(toolResults(P, S))) $("#" + id).innerHTML = html;
  };
  document.addEventListener("input", onField);
  // Enter in a field must not reload the page.
  document.addEventListener("submit", (e) => { if (e.target.matches("[data-form]")) e.preventDefault(); });
  document.addEventListener("input", (e) => {
    if (e.target.id !== "q") return;
    S.q = e.target.value;
    $("#results").innerHTML = results();
    rememberQuery();
  });
  document.addEventListener("change", (e) => {
    if (!e.target.matches(".town")) return;
    if (e.target.value === "here") { e.target.value = P.townName; e.target.blur(); locate(false); return; }
    S.locError = "";
    P.setTown(e.target.value); store.set("town", P.townName); render();
  });
  document.addEventListener("keydown", (e) => {
    if (S.tab !== "today" || e.target.closest("input,select")) return;
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  });
  addEventListener("popstate", (e) => { S.tab = e.state?.tab || "month"; S.tool = e.state?.tool || ""; render(); scrollTo(0, e.state?.y || 0); });
  // Android back: previous tab first, then leave the app from the calendar.
  if (native) App.addListener("backButton", () => (S.tab === "month" ? App.exitApp() : history.back()));
  render();
  // Refresh a shared location without prompting again.
  if (useHere) navigator.permissions?.query({ name: "geolocation" }).then((p) => p.state === "granted" && locate(true)).catch(() => {});
  if (view === "planner") $(".tips")?.scrollIntoView();
  if (new URLSearchParams(location.search).get("year") === "2028") $("#y2028")?.scrollIntoView();

  if (!native) {
    const running = buildOf(document.head.innerHTML);
    checkForUpdate(running);
    setInterval(() => checkForUpdate(running), 30 * 60000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) checkForUpdate(running); });
  }

  // Keep "today" and the next prayer current.
  let current = P.today;
  const tick = () => {
    if (document.querySelector(".tearing") || document.activeElement?.matches("select, input, textarea")) return;
    if (current !== P.today) {
      if (S.sel === current && P.inRange(P.today)) { S.sel = P.today; S.ym = clampMonth(S.sel); }
      current = P.today;
      render();
    } else if (S.tab === "today" && S.sel === current) render();
  };
  setInterval(tick, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
}

// Fires before or after start() finishes, so listen from the beginning.
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installPrompt = e; if (S) render(); });
addEventListener("appinstalled", () => { installPrompt = null; if (S) render(); });

start().then(
  () => { if (!native && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {}); },
  () => { $("#view").innerHTML = '<p class="boot">The calendar could not load. Check your connection and reload.<br><a href="2027/">View the 2027 holiday list</a></p>'; },
);

