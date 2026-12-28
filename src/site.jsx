import { Daily, TodayPreview } from "./daily";
import { todayIST, malayalam, alternateDate } from "./almanac.mjs";
import { createRoot } from "react-dom/client";
import { GlassButton } from "./glass/glass-button";
import { GlassTabs } from "./glass/glass-tabs";
const $ = (id) => document.getElementById(id);
const dialog = document.querySelector("dialog");
const base = "https://arsxd.github.io/kerala-calendar/";
const kinds = {
  holidays: "PWF",
  bank: "B",
  office: "PWC",
  restricted: "R",
};
const date = (iso) => new Date(iso + "T00:00:00Z");
const format = (d, opts) =>
  opts
    ? d.toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" })
    : d.toISOString().slice(0, 10).split("-").reverse().join("-");
const eraDate = (value) =>
  value
    .split("-")
    .map((v) => v.padStart(2, "0"))
    .join("-");
const label = () => $("type").selectedOptions[0].text;
const safe = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const pad = (n) => String(n).padStart(2, "0");
let data,
  year,
  selected,
  objectURLs = [];
for (let m = 1; m <= 12; m++)
  $("month").add(
    new Option(
      format(new Date(Date.UTC(2000, m - 1)), { month: "long" }),
      pad(m),
    ),
  );

async function read(url) {
  const result = await fetch(url);
  if (!result.ok) throw Error(url);
  return result.json();
}
const editions = new Map();
let dailyDate = todayIST();
const dailyRoot = createRoot($("daily"));
async function edition(chosen) {
  if (editions.has(chosen)) return editions.get(chosen);
  const next = await read(chosen + "/calendar.json");
  const files = ["complete"];
  if (chosen === "2027") {
    const bank = await read("2027/bank.json");
    next.bank = bank.events;
    next.bankSource = bank.source;
    files.push("bank");
  }
  const blocks = new Map();
  for (const file of files) {
    const raw = await (await fetch(chosen + "/" + file + ".ics")).text();
    for (const block of raw.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g) || []) {
      const id = block.match(/UID:\d{4}-(\w+)@/)[1];
      blocks.set(id, block);
    }
  }
  const events = next.events.concat(next.bank || []);
  if (blocks.size !== events.length) throw Error("Calendar mismatch");
  next.single = {};
  for (const event of events) {
    const block = blocks.get(event.id);
    if (!block) throw Error(event.id);
    next.single[event.id] = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//arsxd//Kerala Holidays//EN",
      "COLOR:red",
      "X-APPLE-CALENDAR-COLOR:#FF0000",
      block,
      "END:VCALENDAR",
      "",
    ].join("\r\n");
  }
  editions.set(chosen, next);
  return next;
}
async function load(targetMonth) {
  const chosen = $("year").value;
  const next = await edition(chosen);
  if (chosen !== $("year").value) return;
  year = chosen;
  data = next;
  const page = new URL(location.href);
  if (page.searchParams.get("year") || targetMonth) {
    page.searchParams.set("year", year);
    history.replaceState(null, "", page);
  }
  const today = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "numeric",
  }).formatToParts(new Date());
  month =
    today.find((p) => p.type === "year").value === year
      ? Number(today.find((p) => p.type === "month").value)
      : 1;
  if (targetMonth) month = targetMonth;
  const partial = years[year].fixed_only;
  $("partial").hidden = !partial;
  $("partial").textContent =
    year + " · Fixed dates only. Office closures are unverified.";
  $("gazette").hidden = Boolean(partial);
  $("type").querySelector('[value="bank"]').disabled = !data.bank;
  if (partial || (!data.bank && $("type").value === "bank"))
    $("type").value = "holidays";
  $("type").hidden = !!partial;
  $("delhi").hidden = $("complete").hidden = year !== "2027";
  $("pdf").hidden = year !== "2027";
  $("month").value = $("search").value = "";
  plan();
  render();
}
const preview = createRoot($("day-preview"));
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
function applyTheme() {
  const choice = $("theme").value;
  const dark = choice === "dark" || (choice === "auto" && systemTheme.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  $("theme-icon").setAttribute(
    "d",
    dark
      ? "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"
      : "M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  );
  $("theme").title = "Appearance · " + $("theme").selectedOptions[0].text;
}
try {
  const stored = localStorage.getItem("kerala.theme");
  if (["light", "dark"].includes(stored)) $("theme").value = stored;
} catch {}
$("theme").onchange = () => {
  try {
    localStorage.setItem("kerala.theme", $("theme").value);
  } catch {}
  applyTheme();
};
systemTheme.addEventListener("change", applyTheme);
applyTheme();
let focusPanel = null;
let useMalayalam = false;
try {
  useMalayalam = localStorage.getItem("kerala.names") === "ml";
} catch {}
$("lang").onclick = $("english").onclick = (event) => {
  useMalayalam = event.currentTarget.id === "lang";
  try {
    localStorage.setItem("kerala.names", useMalayalam ? "ml" : "en");
  } catch {}
  render();
};
const mobile = matchMedia("(max-width: 800px)");
mobile.addEventListener("change", render);

function searchKey(value) {
  return value
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s.\-\u200c\u200d]/g, "");
}

function render() {
  if (!data) return;
  const key = $("type").value;
  $("lang").setAttribute("aria-pressed", String(useMalayalam));
  $("english").setAttribute("aria-pressed", String(!useMalayalam));
  $("english").title = "Show English holiday names";
  $("lang").title = "Show Malayalam holiday names";
  $("language").hidden = view === "breaks";
  $("week").innerHTML = (
    useMalayalam ? "ഞാ തി ചൊ ബു വ്യാ വെ ശ" : "Sun Mon Tue Wed Thu Fri Sat"
  )
    .split(" ")
    .map((d) => "<span>" + d + "</span>")
    .join("");
  $("year").hidden = view === "today";
  $("partial").hidden = view === "today" || !years[year].fixed_only;
  $("daily").hidden = view !== "today";
  if (view !== "today") dailyRoot.render(null);
  const note = {
    bank: "Includes Sundays and second and fourth Saturdays. Check local branch notices.",
    office:
      "Includes Sundays and second Saturdays when Kerala government offices are closed.",
    restricted:
      "Only eligible groups can take these holidays. Select a date to check eligibility.",
  }[key];
  $("scopeNote").hidden = !note;
  $("scopeNote").textContent = note || "";
  if (key === "bank") {
    $("citation").textContent =
      "Kerala Government Diary 2027 · NI Act holidays, page 183";
    $("gazette").href = data.bankSource;
    $("gazette").textContent = "Bank holiday list ↗";
  } else {
    $("citation").textContent = data.source;
    $("gazette").href = years[year].pdf_url || data.qr_url;
    $("gazette").textContent = years[year].pdf_url
      ? "Gazette PDF ↗"
      : "Gazette portal ↗";
  }
  $("json").href = year + (key === "bank" ? "/bank.json" : "/calendar.json");
  selected =
    key === "bank"
      ? data.bank
      : data.events.filter((e) => kinds[key].includes(e.id[0]));
  controls();
  const monthly = view === "month";
  const tipParent = mobile.matches ? $("agenda") : $("calendar");
  if ($("leaveTip").parentElement !== tipParent)
    tipParent.append($("leaveTip"));
  if (!monthly) $("leaveTip").hidden = true;
  $("search").placeholder = monthly ? "Search month" : "Search holidays";
  $("dates").hidden = view === "breaks" || view === "today";
  $("breaks").hidden = view !== "breaks";
  $("dates").classList.toggle("listView", !monthly);
  $("month").hidden = monthly;
  $("calendar").hidden = !monthly;
  $("arrows").hidden = !monthly;
  document.body.dataset.view = view;
  $("title").textContent =
    view === "today"
      ? dailyDate === todayIST()
        ? "Today"
        : "Day view"
      : monthly
        ? $("month").options[month].text
        : view === "list"
          ? "Holidays"
          : "Leave planner";
  $("dates").classList.toggle(
    "busy",
    monthly &&
      selected.filter((e) => e.date.slice(5, 7) === pad(month)).length >= 3,
  );
  if (view === "today")
    showDaily().catch(() =>
      dailyRoot.render(<p>Could not load daily details. Please reload.</p>),
    );
  if (monthly) {
    const currentUrl = new URL(location.href);
    if (
      currentUrl.searchParams.has("month") ||
      currentUrl.searchParams.has("year") ||
      month !== 1
    ) {
      currentUrl.searchParams.set("month", month);
      currentUrl.searchParams.set("year", year);
      history.replaceState(null, "", currentUrl);
    }
    drawMonth();
  }
  $("jump").hidden = !monthly;
  $("mobileEra").hidden = !monthly || year !== "2027";
  if (!$("mobileEra").hidden) {
    const start = malayalam(year + "-" + pad(month) + "-01");
    const end = malayalam(year + "-" + pad(month) + "-28");
    $("mobileEra").textContent =
      start.name +
      (start.year !== end.year ? " " + start.year : "") +
      " – " +
      end.name +
      " · " +
      end.year;
  }
  $("resetMonth").hidden =
    !years[todayIST().slice(0, 4)] ||
    todayIST().startsWith(year + "-" + pad(month));
  if (monthly) {
    showNext(key);
    showBreak();
  } else $("upNext").hidden = true;
  preview.render(
    monthly ? (
      <TodayPreview
        onOpen={(panel) => {
          focusPanel = panel;
          goDay(todayIST());
        }}
      />
    ) : null,
  );
  const apps = calendarApps(key);
  if ($("appLinks").dataset.key !== key) {
    $("appLinks").dataset.key = key;
    $("connectHint").textContent = label() + " · Auto-updates";
    $("appLinks").innerHTML = apps
      .map(
        ([id, name, href, hint]) =>
          `<a href="${href}" ${id === "apple" ? "" : 'target="_blank" rel="noopener"'}>
        <img src="assets/${id}.svg" width="26" height="26" alt="">
        <span>${name}<small>${hint}</small></span>
        <svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></a>`,
      )
      .join("");
    $("appLinks")
      .querySelectorAll("a")
      .forEach((link, i) => {
        const id = apps[i][0];
        if (id === "google" || id === "apple")
          link.onclick = () => subscribe(id);
      });
  }
  $("saveIcs").href = year + "/" + key + ".ics";
  $("saveIcs").querySelector("span").textContent = year + " (.ics)";
  $("csv").href = year + "/" + key + ".csv";
  const query = searchKey($("search").value);
  const matches = selected.filter(
    (e) =>
      e.date.slice(5, 7).startsWith(monthly ? pad(month) : $("month").value) &&
      [
        e.name,
        e.alias,
        e.malayalam_name,
        e.title,
        e.weekday,
        e.category,
        e.eligibility,
        e.date,
        format(date(e.date)),
      ].some((field) => field && searchKey(field).includes(query)),
  );
  $("count").textContent = monthly
    ? label() + " · " + matches.length
    : matches.length + " of " + selected.length + " dates";
  objectURLs.forEach((url) => URL.revokeObjectURL(url));
  objectURLs = [];
  $("list").replaceChildren();
  for (const e of matches) {
    const row = document.createElement("div");
    row.className = "row";
    row.id = "day-" + e.date;
    const d = date(e.date);
    const translated = useMalayalam && e.malayalam_name;
    row.innerHTML = `
      <details>
        <summary>
          <time datetime="${e.date}" title="${format(d)}">${monthly ? e.date.slice(-2) : format(d)}</time>
          <span class="weekday">${e.weekday.slice(0, 3)}</span>
          <span class="eventName" lang="${translated ? "ml" : "en"}">${safe(translated || e.short_name || e.name)}</span>
          ${e.moon_dependent ? '<span class="warn" title="Moon-dependent" aria-label="Moon-dependent">☾</span>' : ""}
        </summary>
        <div>
          ${monthly ? `<small>${e.weekday} · ${format(d)}</small>` : ""}
          ${translated ? `<small>${safe(e.name)}</small>` : e.malayalam_name ? `<small lang="ml">${safe(e.malayalam_name)}${e.local_name && !e.malayalam_name.includes(e.local_name) ? " · " + safe(e.local_name) : ""}</small>` : ""}
          ${!translated && e.short_name ? `<small>${safe(e.alias || e.name)}</small>` : ""}
          ${e.moon_dependent ? '<small class="warn">Date may change with moon sighting.</small>' : ""}
          ${e.eligibility ? `<small>${safe(e.eligibility)}</small>` : ""}
          ${e.malayalam ? `<small>Malayalam ${eraDate(e.malayalam)} · Saka ${eraDate(e.saka)}</small>` : ""}
        </div>
      </details>
      <a><svg viewBox="0 0 24 24"><path d="M4 5h16v16H4zM8 2v6m8-6v6M4 10h16m-8 3v6m-3-3h6"/></svg></a>`;
    const a = row.querySelector("a");
    a.download = format(d) + "-" + e.id + ".ics";
    a.title = "Add " + (e.short_name || e.name) + " to calendar (.ics)";
    a.setAttribute("aria-label", a.title);
    a.href = URL.createObjectURL(
      new Blob([data.single[e.id]], { type: "text/calendar;charset=utf-8" }),
    );
    objectURLs.push(a.href);
    $("list").append(row);
  }
  if (!matches.length)
    $("list").innerHTML =
      monthly && !query && years[year].fixed_only
        ? "<p>No fixed dates this month. Open List to see the full selection.</p>"
        : monthly && !query
          ? "<p>No " + label().toLowerCase() + " this month.</p>"
          : "<p>No matching dates. Try another month or clear the search.</p>";
}
function feedUrl(key) {
  return base + (key === "holidays" ? "kerala.ics" : "feeds/" + key + ".ics");
}
function calendarApps(key) {
  const url = feedUrl(key);
  const apple = url.replace("https:", "webcal:");
  const feed = encodeURIComponent(apple);
  const outlook =
    "/calendar/0/addfromweb?name=" +
    encodeURIComponent("Kerala · " + label()) +
    "&amp;url=" +
    feed;
  return [
    [
      "google",
      "Google Calendar",
      "https://calendar.google.com/calendar/r?cid=" + feed,
      "Desktop preferred",
    ],
    ["apple", "Apple Calendar", apple, "iPhone, iPad & Mac"],
    [
      "outlook",
      "Outlook.com",
      "https://outlook.live.com" + outlook,
      "Personal",
    ],
    [
      "office",
      "Microsoft 365",
      "https://outlook.office.com" + outlook,
      "Work or school",
    ],
  ];
}
function subscribe(setup) {
  $("heading").textContent = "Add to calendar";
  const key = $("type").value;
  const apps = calendarApps(key);
  const url = feedUrl(key);
  const coverage = Object.keys(years)
    .filter((y) =>
      key === "bank"
        ? y === "2027"
        : !years[y].fixed_only || kinds[key].includes("F"),
    )
    .map((y) => {
      const scope = years[y].fixed_only
        ? "Fixed dates only"
        : key === "holidays"
          ? "Full holiday list"
          : label();
      return safe(y) + " · " + safe(scope);
    })
    .join("<br>");
  const provider = (app, name, href, hint = "") => `
    <a class="button provider" href="${href}" ${app === "apple" ? "" : 'target="_blank" rel="noopener"'}>
      <img src="assets/${app}.svg" alt="" width="30" height="30">
      <span>${name}</span>
      ${hint ? `<span class="hint">${hint}</span>` : ""}
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>
    </a>`;
  $("body").innerHTML =
    `<p class="coverage">${coverage}</p>
     <p>Choose your app and confirm to get updates.</p>
     <div class="providers">
       ${apps.map((app) => provider(...app)).join("")}
     </div>
     <details><summary>Calendar didn’t open?</summary>` +
    '<input aria-label="Subscription URL" readonly value="' +
    url +
    '"><button id="copy">Copy subscription link</button>' +
    '<details id="google-help"><summary>Google Calendar</summary>Copy the link. Open <a href="https://calendar.google.com/calendar/r/settings/addbyurl" target="_blank" rel="noopener">Google Calendar → From URL</a>. Paste the link and select <b>Add calendar</b>. If the setup page doesn’t open, try a computer and choose Other calendars → + → From URL. <p>For red holidays, find the new calendar under Other calendars and select ⋮ → red. You can also add the custom colour <b>#FF0000</b>.</p></details>' +
    '<details><summary>Outlook</summary>Copy the link. In <a href="https://outlook.live.com/calendar/">Outlook on the web</a>, choose Add calendar → Subscribe from web. Paste the address, name the calendar and select Import.</details>' +
    '<details id="apple-help"><summary>Apple Calendar</summary>Copy the link above and open the Calendar app. <p>Mac · Choose File → New Calendar Subscription. Paste the link and click Subscribe.</p>iPhone or iPad · Tap Calendars → Add Calendar → Add Subscription Calendar. Paste the link and confirm.</details></details>' +
    '<a class="button" download href="' +
    year +
    "/" +
    key +
    '.ics">Download ' +
    year +
    " only (.ics)</a><small>One-time copy. Skip this if you subscribed.</small>";
  // Browsers can route webcal back to themselves. Keep the manual path visible.
  const manual = dialog.querySelector("details");
  function showSetup(app) {
    manual.open = true;
    $("google-help").open = app === "google";
    $("apple-help").open = app === "apple";
    manual.querySelector("summary").textContent =
      app === "apple"
        ? "Apple Calendar didn’t open?"
        : "Google didn’t open? Add by URL";
    manual.scrollIntoView({ block: "nearest" });
  }
  dialog.querySelector('a[href^="https://calendar.google.com/"]').onclick =
    () => showSetup("google");
  dialog.querySelector('a[href^="webcal:"]').onclick = () => showSetup("apple");
  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      $("copy").textContent = "Link copied";
    } catch {
      dialog.querySelector("input").select();
      $("copy").textContent = "Select Copy on your device";
    }
  };
  dialog.showModal();
  if (setup === "apple" || setup === "google") showSetup(setup);
}
function saveLeave(iso) {
  const compact = (d) => d.replaceAll("-", "");
  const next = date(iso);
  next.setUTCDate(next.getUTCDate() + 1);
  const file = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//arsxd//Kerala Calendar//EN",
    "BEGIN:VEVENT",
    "UID:leave-" + iso + "@arsxd.github.io",
    "DTSTAMP:" +
      new Date()
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d+Z/, "Z"),
    "DTSTART;VALUE=DATE:" + compact(iso),
    "DTEND;VALUE=DATE:" + compact(isoDay(next)),
    "SUMMARY:Planned leave",
    "STATUS:TENTATIVE",
    "TRANSP:TRANSPARENT",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([file], { type: "text/calendar;charset=utf-8" }),
  );
  a.download = "leave-" + iso + ".ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
let suggestions = [];
let showingBreak = false;
const isoDay = (d) => d.toISOString().slice(0, 10);
const shortDate = (d) => format(d, { day: "numeric", month: "short" });
function showNext(key) {
  const today = todayIST();
  const prefix = year + "-" + pad(month);
  const inMonth = selected.filter((event) => event.date.startsWith(prefix));
  const next =
    inMonth.find((event) => event.date >= today) ||
    (prefix <= today.slice(0, 7)
      ? selected.find((event) => event.date >= today)
      : null);
  const button = $("upNext");
  button.hidden = !next;
  if (!next) return;
  const distance = (Date.parse(next.date) - Date.parse(today)) / 86400000;
  const category = {
    holidays: "holiday",
    bank: "bank closure",
    office: "office closure",
    restricted: "restricted holiday",
  }[key];
  const when =
    distance === 0
      ? "Today"
      : distance === 1
        ? "Tomorrow"
        : "in " + distance + " days";
  const name =
    (useMalayalam && next.malayalam_name) || next.short_name || next.name;
  const caption = next.id.startsWith("F")
    ? "Fixed date"
    : prefix > today.slice(0, 7) && inMonth.includes(next) && distance > 31
      ? "First " + category
      : "Next " + category;
  button.innerHTML = `<span>${caption} · ${when}</span><strong><span class="nextDate">${shortDate(date(next.date))} · </span>${safe(name)}${next.moon_dependent ? " ☾" : ""}</strong><span>${next.weekday} · ${format(date(next.date))} ↗</span>`;
  button.onclick = () => goDay(next.date);
}

function showBreak() {
  const tip = $("leaveTip");
  const prefix = year + "-" + pad(month);
  const suggestion = suggestions.find(
    (item) =>
      item.holidays.some((h) => isoDay(h.d).startsWith(prefix)) &&
      isoDay(item.first) >= todayIST(),
  );
  tip.hidden =
    !suggestion || years[year].fixed_only || $("type").value !== "holidays";
  if (tip.hidden) return;
  const { first, last, leave, length, holidays } = suggestion;
  const uncertain = holidays.some((h) => h.event.moon_dependent);
  const range = shortDate(first) + " – " + shortDate(last);
  const action = leave
    ? "Take " +
      format(leave, { weekday: "short", day: "numeric", month: "short" }) +
      " off"
    : "No leave needed";
  $("previewBreak").innerHTML =
    `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16V10a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v6M4 13h16M2 12v7m20-7v7M2 17h20"/></svg><span><strong>${length} days off · ${range}</strong><small>${action} · ${$("weekend").selectedIndex === 0 ? "Sat–Sun weekend" : $("weekend").selectedOptions[0].text}${uncertain ? " · Tentative" : ""}</small></span><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>`;
  $("breakInfo").innerHTML =
    `<span>${holidays.map((h) => safe(h.event.short_name || h.event.name)).join(" · ")}</span><button>All breaks →</button>`;
  $("breakInfo").querySelector("button").onclick = () => changeView("breaks");
  if (leave) {
    const button = document.createElement("button");
    button.textContent = "Save leave day (.ics)";
    button.onclick = () => saveLeave(isoDay(leave));
    $("breakInfo").prepend(button);
  }
  $("previewBreak").setAttribute("aria-expanded", String(showingBreak));
  $("breakInfo").hidden = !showingBreak;
  for (const cell of $("grid").children) {
    const d = date(cell.dataset.date);
    cell.classList.toggle("vacation", showingBreak && d >= first && d <= last);
    cell.classList.toggle("leave", showingBreak && !!leave && +d === +leave);
    if (showingBreak && leave && +d === +leave)
      cell.setAttribute(
        "aria-label",
        cell.getAttribute("aria-label") + ", take leave",
      );
  }
}
$("previewBreak").onclick = () => {
  showingBreak = !showingBreak;
  drawMonth();
  showBreak();
};
function plan() {
  if (!data) return;
  const named = data.events.filter((e) => "PWF".includes(e.id[0]));
  const byDate = new Map(named.map((e) => [e.date, e]));
  const days = [];
  for (
    let d = date(year + "-01-01");
    d.getUTCFullYear() === Number(year);
    d.setUTCDate(d.getUTCDate() + 1)
  ) {
    const event = byDate.get(d.toISOString().slice(0, 10));
    const saturday =
      d.getUTCDay() === 6 &&
      [true, d.getUTCDate() >= 8 && d.getUTCDate() <= 14, false][
        $("weekend").selectedIndex
      ];
    days.push({
      d: new Date(d),
      event,
      off: Boolean(event || saturday || !d.getUTCDay()),
    });
  }
  const options = [];
  for (let i = 0; i < days.length; i++) {
    if (!days[i].off || days[i - 1]?.off) continue;
    let j = i,
      leave = null;
    while (days[j]?.off) j++;
    if (!$("budget").selectedIndex && days[j + 1]?.off) {
      leave = days[j++].d;
      while (days[j]?.off) j++;
    }
    const holidays = days.slice(i, j).filter((day) => day.event);
    if (j - i >= 3 && holidays.length) options.push({ i, j, leave, holidays });
  }
  const partial = years[year].fixed_only;
  $("calculator").hidden = partial;
  const first = year + "-01-01",
    last = year + "-12-31";
  for (const id of ["from", "through"]) {
    const el = $(id);
    el.min = first;
    el.max = last;
    if (el.dataset.year !== year) el.value = id === "from" ? first : last;
    el.dataset.year = year;
  }
  const from = $("from").value,
    through = $("through").value;
  const range = days.filter(({ d }) => d >= date(from) && d <= date(through));
  $("working").textContent =
    from >= first && through <= last && range.length
      ? range.filter((day) => !day.off).length +
        " working days · " +
        range.length +
        " calendar days"
      : "Choose a valid date range in " + year + ".";
  const breaks = partial
    ? []
    : options.filter((o) => !options.some((p) => p.i < o.i && p.j >= o.j));
  suggestions = breaks
    .map((o) => ({
      ...o,
      first: days[o.i].d,
      last: days[o.j - 1].d,
      length: o.j - o.i,
    }))
    .sort((a, b) => b.length - a.length);
  $("ideas").innerHTML =
    breaks
      .map(
        ({ i, j, leave, holidays }) =>
          "<article><b>" +
          (j - i) +
          " days</b><strong>" +
          format(days[i].d) +
          " – " +
          format(days[j - 1].d) +
          "</strong><br>" +
          (leave ? "Take leave on " + format(leave) : "No leave needed") +
          "<small>" +
          holidays.map((h) => safe(h.event.title)).join(" · ") +
          "</small>" +
          (leave
            ? '<button data-leave="' +
              isoDay(leave) +
              '">Save leave day (.ics)</button>'
            : "") +
          "</article>",
      )
      .join("") ||
    (partial
      ? "<p>Leave suggestions will appear when the full holiday schedule is published.</p>"
      : "<p>No matching breaks.</p>");
  $("ideas")
    .querySelectorAll("[data-leave]")
    .forEach((button) => {
      button.onclick = () => saveLeave(button.dataset.leave);
    });
  $("breaks").lastElementChild.textContent =
    "Based on " +
    named.length +
    " holidays in " +
    year +
    " and your chosen weekend. Check your employer’s schedule before booking.";
}
let years;
function failed() {
  $("count").textContent =
    "Could not load dates. Reload this page to try again.";
}
async function init() {
  years = await read("data/years.json");
  $("year").replaceChildren(
    ...Object.keys(years)
      .reverse()
      .map((y) => new Option(y, y)),
  );
  const params = new URLSearchParams(location.search);
  const requested = params.get("year");
  if (params.get("view") === "list") view = "list";
  if (params.get("view") === "planner") view = "breaks";
  if (params.get("type") === "bank" && view !== "breaks")
    $("type").value = "bank";
  $("year").value = Object.hasOwn(years, requested)
    ? requested
    : Object.keys(years)
        .filter((y) => !years[y].fixed_only)
        .sort()
        .at(-1);
  for (const id of ["weekend", "budget"]) {
    try {
      const saved = localStorage.getItem("kerala." + id);
      if (saved !== null && $(id).options[saved])
        $(id).selectedIndex = Number(saved);
    } catch {}
  }
  const requestedMonth = Number(params.get("month"));
  await load(
    Number.isInteger(requestedMonth) &&
      requestedMonth >= 1 &&
      requestedMonth <= 12
      ? requestedMonth
      : undefined,
  );
  const shared = params.get("date");
  if (validDate(shared)) await goDay(shared);
  else if (params.get("view") === "today") await goDay(todayIST());
  let touch;
  $("grid").addEventListener(
    "touchstart",
    (e) => {
      touch = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  $("grid").addEventListener(
    "touchend",
    (e) => {
      if (!touch) return;
      const dx = e.changedTouches[0].clientX - touch.clientX,
        dy = e.changedTouches[0].clientY - touch.clientY;
      touch = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy))
        changeMonth(dx < 0 ? 1 : -1);
    },
    { passive: true },
  );
  $("from").onchange = $("through").onchange = plan;
  let current = todayIST();
  setInterval(() => {
    if (current !== todayIST()) {
      const follow = view === "today" && dailyDate === current;
      current = todayIST();
      if (follow) goDay(current);
      else if (view === "month") render();
    }
  }, 30000);
  if (params.get("subscribe") === "1") {
    subscribe();
    const url = new URL(location.href);
    url.searchParams.delete("subscribe");
    history.replaceState(null, "", url);
  }
  $("year").onchange = () => load(month).catch(failed);
  $("filterToggle").onclick = () => {
    const toggle = $("filterToggle");
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    if (open && $("search").value) {
      $("search").value = "";
      render();
    }
  };
  $("search").oninput = render;
  $("type").onchange = () => {
    const url = new URL(location.href);
    if ($("type").value === "bank") url.searchParams.set("type", "bank");
    else url.searchParams.delete("type");
    history.replaceState(null, "", url);
    $("search").value = "";
    render();
  };
  $("month").onchange = render;
  $("weekend").onchange = $("budget").onchange = () => {
    try {
      localStorage.setItem("kerala.weekend", $("weekend").selectedIndex);
      localStorage.setItem("kerala.budget", $("budget").selectedIndex);
    } catch {}
    plan();
  };
}

let month = 1,
  view = "month";
const actions = createRoot($("actions")),
  arrows = createRoot($("arrows")),
  tabs = createRoot($("tabs"));
const icon = (path) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={path} />
  </svg>
);
$("resetMonth").onclick = () => {
  $("year").value = todayIST().slice(0, 4);
  load(Number(todayIST().slice(5, 7))).catch(failed);
};
$("months").onbeforetoggle = (event) => {
  if (event.newState !== "open") return;
  $("monthChoices").replaceChildren(
    ...Array.from($("month").options)
      .slice(1)
      .map((option, i) => {
        const button = document.createElement("button");
        button.textContent = option.text.slice(0, 3);
        button.setAttribute("aria-label", option.text);
        button.setAttribute("aria-pressed", String(month === i + 1));
        button.onclick = () => {
          $("months").hidePopover();
          showingBreak = false;
          month = i + 1;
          $("search").value = "";
          render();
        };
        return button;
      }),
  );
};
function changeMonth(offset) {
  showingBreak = false;
  month = ((month - 1 + offset + 12) % 12) + 1;
  if ((offset === 1 && month === 1) || (offset === -1 && month === 12)) {
    const adjacent = String(Number(year) + offset);
    if (years[adjacent]) {
      $("year").value = adjacent;
      load(month).catch(failed);
      return;
    }
    month = offset === 1 ? 12 : 1;
    return;
  }
  $("search").value = "";
  render();
}
function changeView(v) {
  window.scrollTo(0, 0);

  if (v === "today") return goDay(todayIST());
  if (v === view) return;
  if (v === "month" && $("month").value) month = Number($("month").value);
  $("month").value = $("search").value = "";
  if (v === "breaks") $("type").value = "holidays";
  view = v;
  const url = new URL(location.href);
  url.searchParams.delete("date");
  if ($("type").value === "bank") url.searchParams.set("type", "bank");
  else url.searchParams.delete("type");
  url.searchParams.delete("subscribe");
  if (v === "breaks") url.searchParams.set("view", "planner");
  else if (v === "list") url.searchParams.set("view", "list");
  else url.searchParams.delete("view");
  history.replaceState(null, "", url);
  render();
}
function controls() {
  const key = $("type").value;
  actions.render(
    <>
      <GlassButton
        asChild
        size="md"
        icon={icon("M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5")}
        iconPosition="start"
      >
        <a
          aria-label={"Download " + year + " calendar"}
          id="download"
          href={year + "/" + key + ".ics"}
          download
        >
          Download {year}
        </a>
      </GlassButton>
      <GlassButton
        id="subscribe"
        material="tinted"
        size="md"
        onClick={subscribe}
        icon={icon("M12 4v16M4 12h16")}
        iconPosition="start"
      >
        Add to calendar
      </GlassButton>
    </>,
  );
  arrows.render(
    <>
      {[-1, 1].map((n) => (
        <GlassButton
          className="arrow"
          disabled={
            ((n === -1 && month === 1) || (n === 1 && month === 12)) &&
            !years[Number(year) + n]
          }
          key={n}
          aria-label={n < 0 ? "Previous month" : "Next month"}
          onClick={() => changeMonth(n)}
        >
          {icon(n < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7")}
        </GlassButton>
      ))}
    </>,
  );
  tabs.render(
    <GlassTabs
      surface="liquid"
      className="bg-white/85 backdrop-blur-xl shadow-sm"
      size="lg"
      aria-label="Calendar view"
      value={view}
      onValueChange={changeView}
      options={[
        {
          value: "month",
          label: "Month",
          icon: icon("M3 5h18v16H3zM3 10h18M7 3v4m10-4v4M8 15h1m5 0h1"),
        },
        {
          value: "today",
          label: view === "today" && dailyDate !== todayIST() ? "Day" : "Today",
          icon: icon(
            "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1m12-12 1-1",
          ),
        },
        {
          value: "list",
          label: "Holidays",
          icon: icon("M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5"),
        },
        {
          value: "breaks",
          label: "Planner",
          icon: icon("M3 7h18v13H3zM8 7V4h8v3M3 12h18M12 11v3"),
        },
      ]}
    />,
  );
}
function validDate(iso) {
  return (
    /^202[678]-\d{2}-\d{2}$/.test(iso) &&
    iso >= "2026-12-01" &&
    Number.isFinite(Date.parse(iso)) &&
    date(iso).toISOString().startsWith(iso)
  );
}
async function goDay(iso) {
  if (!validDate(iso)) return;
  dailyDate = iso;
  const y = iso.slice(0, 4);
  if (view !== "today") window.scrollTo(0, 0);
  view = "today";
  const url = new URL(location.href);
  url.search = iso === todayIST() ? "?view=today" : "?date=" + iso;
  history.replaceState(null, "", url);
  if (years[y] && year !== y) {
    $("year").value = y;
    await load(Number(iso.slice(5, 7)));
  } else {
    if (years[y]) month = Number(iso.slice(5, 7));
    render();
  }
}
async function showDaily() {
  const loaded = await Promise.all(Object.keys(years).sort().map(edition));
  if (view !== "today") return;
  const all = loaded.flatMap((d) => d.events),
    banks = loaded.flatMap((d) => d.bank || []);
  const y = dailyDate.slice(0, 4);
  dailyRoot.render(
    <Daily
      focusPanel={focusPanel}
      preferML={useMalayalam}
      siteUrl={base}
      iso={dailyDate}
      go={goDay}
      all={all}
      banks={banks}
      available={(iso, bank) =>
        bank
          ? !!editions.get(iso.slice(0, 4))?.bank
          : years[iso.slice(0, 4)]?.regular
      }
      returnToMonth={
        years[y]
          ? () => {
              changeView("month");
            }
          : null
      }
      download={(e) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob([editions.get(y).single[e.id]], { type: "text/calendar" }),
        );
        a.download = e.date + ".ics";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      }}
    />,
  );
  focusPanel = null;
}
const alternate = $("alternate");
try {
  const previous = localStorage.getItem("kerala.alternate");
  if (Array.from(alternate.options).some((o) => o.value === previous))
    alternate.value = previous;
} catch {}
alternate.onchange = () => {
  try {
    localStorage.setItem("kerala.alternate", alternate.value);
  } catch {}
  drawMonth();
  showBreak();
};

function drawMonth() {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const total = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const grid = $("grid");
  grid.replaceChildren();
  const calendar = alternate.value;
  grid.classList.toggle("dual", !!calendar);
  const ranges = [];
  let estimated = false;
  for (let n = 1; n <= total; n++) {
    const iso = year + "-" + pad(month) + "-" + pad(n);
    const holiday = selected.find((e) => e.date === iso);
    const keyBank = $("type").value === "bank";
    const regular = keyBank
      ? holiday?.regular_closure
      : data.events.some((e) => e.date === iso && e.regular_closure);
    const named =
      holiday &&
      holiday.id[0] !== "C" &&
      !(keyBank && holiday.name === holiday.regular_closure);
    const cell = document.createElement("button");
    cell.dataset.date = iso;
    cell.textContent = n;
    const extra = calendar && alternateDate(iso, calendar);
    if (extra) {
      const sub = document.createElement("span");
      sub.textContent = extra.day;
      sub.className = extra.day === 1 ? "new-month" : "";
      cell.append(sub);
      estimated ||= extra.approx;
      const period = extra.name + " " + extra.year;
      if (ranges.at(-1) !== period) ranges.push(period);
    }
    if (n === 1) cell.style.gridColumnStart = first.getUTCDay() + 1;
    if (named) cell.classList.add("named");
    else if (regular) cell.classList.add("regular");
    if (iso === todayIST()) cell.setAttribute("aria-current", "date");
    if (holiday) cell.title = holiday.title;
    cell.setAttribute(
      "aria-label",
      format(date(iso)) +
        (holiday ? " " + holiday.title : "") +
        (extra
          ? ", " +
            extra.day +
            " " +
            extra.name +
            " " +
            extra.year +
            (extra.approx ? " estimated" : "")
          : ""),
    );
    cell.onclick = () => goDay(iso);
    grid.append(cell);
  }
  $("range").textContent = calendar
    ? (ranges.join(" → ") || "Unavailable in this browser") +
      (estimated ? " · estimated" : "")
    : "";
}
const installed =
  matchMedia("(display-mode: standalone)").matches || navigator.standalone;
$("installGuide").hidden =
  installed || !matchMedia("(pointer: coarse)").matches;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  $("installGuide").hidden = true;
  $("install").hidden = false;
  $("install").onclick = async () => {
    $("install").hidden = true;
    await event.prompt();
    if ((await event.userChoice).outcome === "dismissed")
      $("installGuide").hidden = false;
  };
});
window.addEventListener("appinstalled", () => {
  $("install").hidden = $("installGuide").hidden = true;
});
function connectionStatus() {
  $("offline").hidden = navigator.onLine;
}
window.addEventListener("online", connectionStatus);
window.addEventListener("offline", connectionStatus);
connectionStatus();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {});
init().catch(failed);
