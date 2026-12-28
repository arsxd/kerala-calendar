import { createRoot } from "react-dom/client";
import { GlassButton } from "./glass/glass-button";
import { GlassTabs } from "./glass/glass-tabs";
const $ = (id) => document.getElementById(id);
const dialog = document.querySelector("dialog");
const base = "https://arsxd.github.io/kerala-holidays/";
const kinds = {
  holidays: "PWF",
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
async function load(targetMonth) {
  const chosen = $("year").value;
  const next = await read(chosen + "/calendar.json");
  const raw = await (await fetch(chosen + "/complete.ics")).text();
  const blocks = raw.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g);
  if (blocks?.length !== next.events.length) throw Error("Calendar mismatch");
  next.single = {};
  for (const event of next.events) {
    const block = blocks.find((b) =>
      b.includes("DTSTART;VALUE=DATE:" + event.date.replaceAll("-", "")),
    );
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
  if (partial) $("type").value = "holidays";
  $("type").hidden = !!partial;
  $("delhi").hidden = $("complete").hidden = year !== "2027";
  $("pdf").hidden = year !== "2027";
  $("citation").textContent = data.source;
  const pdf = years[year].pdf_url;
  $("gazette").href = pdf || data.qr_url;
  $("gazette").textContent = pdf ? "Gazette PDF ↗" : "Gazette portal ↗";
  $("json").href = year + "/calendar.json";
  $("month").value = $("search").value = "";
  render();
  plan();
}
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
  const note = {
    office: "Includes Sundays and second Saturdays when Kerala government offices are closed.",
    restricted: "Only eligible groups can take these holidays. Select a date to check eligibility.",
  }[key];
  $("scopeNote").hidden = !note;
  $("scopeNote").textContent = note || "";
  selected = data.events.filter((e) => kinds[key].includes(e.id[0]));
  controls();
  const monthly = view === "month";
  const compact = monthly && mobile.matches;
  $("search").placeholder = monthly ? "Search month" : "Search holidays";
  $("dates").hidden = view === "breaks";
  $("breaks").hidden = view !== "breaks";
  $("dates").classList.toggle("listView", !monthly);
  $("month").hidden = monthly;
  $("calendar").hidden = !monthly;
  $("arrows").hidden = !monthly;
  $("title").textContent = monthly
    ? $("month").options[month].text
    : view === "list"
      ? "Holidays"
      : "Leave planner";
  $("dates").classList.toggle(
    "busy",
    monthly && selected.filter((e) => e.date.slice(5, 7) === pad(month)).length >= 3,
  );
  if (monthly) drawMonth();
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
  $("count").textContent = compact
    ? label() + " (" + matches.length + ")"
    : monthly && !query
      ? matches.length + " this month"
      : matches.length + " of " + selected.length + " dates";
  objectURLs.forEach((url) => URL.revokeObjectURL(url));
  objectURLs = [];
  $("list").replaceChildren();
  for (const e of matches) {
    const row = document.createElement("div");
    row.className = "row";
    row.id = "day-" + e.date;
    const d = date(e.date);
    row.innerHTML = `
      <details>
        <summary>
          <time datetime="${e.date}">${format(d)}</time>
          <span class="weekday">${e.weekday.slice(0, 3)}</span>
          <span class="eventName">${safe(e.short_name || e.name)}</span>
          ${e.moon_dependent ? '<span class="warn" title="Moon-dependent" aria-label="Moon-dependent">☾</span>' : ""}
        </summary>
        <div>
          ${e.malayalam_name ? `<small lang="ml">${safe(e.malayalam_name)}${e.local_name && !e.malayalam_name.includes(e.local_name) ? " · " + safe(e.local_name) : ""}</small>` : ""}
          ${e.short_name ? `<small>${safe(e.alias || e.name)}</small>` : ""}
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
function subscribe() {
  $("heading").textContent = "Add to calendar";
  const key = $("type").value;
  const url = base + (key === "holidays" ? "kerala.ics" : "feeds/" + key + ".ics");
  const apple = url.replace("https:", "webcal:");
  const feed = encodeURIComponent(apple);
  const outlook = "/calendar/0/addfromweb?name=" +
    encodeURIComponent("Kerala · " + label()) + "&amp;url=" + feed;
  const coverage = Object.keys(years)
    .filter((y) => !years[y].fixed_only || kinds[key].includes("F"))
    .map((y) => {
      const scope = years[y].fixed_only
        ? "Fixed dates only"
        : key === "holidays" ? "Full holiday list" : label();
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
       ${provider("google", "Google Calendar", "https://calendar.google.com/calendar/r?cid=" + feed, "Desktop preferred")}
       ${provider("apple", "Apple Calendar", apple)}
       ${provider("outlook", "Outlook.com", "https://outlook.live.com" + outlook, "Personal")}
       ${provider("office", "Microsoft 365", "https://outlook.office.com" + outlook, "Work or school")}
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
      app === "apple" ? "Apple Calendar didn’t open?" : "Google didn’t open? Add by URL";
    manual.scrollIntoView({ block: "nearest" });
  }
  dialog.querySelector('a[href^="https://calendar.google.com/"]').onclick = () => showSetup("google");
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
}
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
  $("ideas").innerHTML =
    options
      .filter((o) => !options.some((p) => p.i < o.i && p.j >= o.j))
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
          "</small></article>",
      )
      .join("") || "<p>No matching breaks.</p>";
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
  $("year").value = Object.hasOwn(years, requested)
    ? requested
    : Object.keys(years)
        .filter((y) => !years[y].fixed_only)
        .sort()
        .at(-1);
  await load();
  if (params.get("subscribe") === "1") subscribe();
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
    $("search").value = "";
    render();
  };
  $("month").onchange = render;
  $("weekend").onchange = $("budget").onchange = plan;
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
function changeMonth(offset) {
  month = ((month - 1 + offset + 12) % 12) + 1;
  if ((offset === 1 && month === 1) || (offset === -1 && month === 12)) {
    const adjacent = String(Number(year) + offset);
    if (years[adjacent]) {
      $("year").value = adjacent;
      load(month).catch(failed);
      return;
    }
  }
  $("search").value = "";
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
      onValueChange={(v) => {
        if (v === view) return;
        if (v === "month" && $("month").value) month = Number($("month").value);
        $("month").value = $("search").value = "";
        if (v === "breaks") $("type").value = "holidays";
        view = v;
        const url = new URL(location.href);
        if (v === "list") url.searchParams.set("view", "list");
        else url.searchParams.delete("view");
        history.replaceState(null, "", url);
        render();
      }}
      options={[
        { value: "month", label: "Month" },
        { value: "list", label: "List" },
        { value: "breaks", label: "Leave planner" },
      ]}
    />,
  );
}
$("week").innerHTML = "Sun Mon Tue Wed Thu Fri Sat"
  .split(" ")
  .map((s) => "<span>" + s + "</span>")
  .join("");
function drawMonth() {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const total = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const grid = $("grid");
  grid.replaceChildren();
  for (let n = 1; n <= total; n++) {
    const iso = year + "-" + pad(month) + "-" + pad(n);
    const holiday = selected.find((e) => e.date === iso);
    const regular = data.events.some(
      (e) => e.date === iso && e.regular_closure,
    );
    const named = holiday && holiday.id[0] !== "C";
    const cell = document.createElement(holiday ? "button" : "span");
    cell.textContent = n;
    if (n === 1) cell.style.gridColumnStart = first.getUTCDay() + 1;
    if (regular) cell.classList.add("regular");
    if (named) cell.classList.add("named");
    if (holiday) {
      cell.title = holiday.title;
      cell.setAttribute("aria-label", format(date(iso)) + " " + holiday.title);
      cell.onclick = () => {
        $("search").value = "";
        render();
        const row = $("day-" + iso);
        row.classList.add("chosen");
        const details = row.querySelector("details");
        if (details) details.open = true;
        row.querySelector("a").focus({ preventScroll: true });
        row.scrollIntoView({ block: "nearest" });
      };
    }
    grid.append(cell);
  }
}
init().catch(failed);
