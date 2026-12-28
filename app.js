const $ = (id) => document.getElementById(id);
const dialog = document.querySelector("dialog");
const base = "https://arsxd.github.io/kerala-holidays/";
const kinds = {
  holidays: "PW",
  office: "PWC",
  restricted: "R",
  delhi: "D",
  complete: "PWRDC",
};
const date = (iso) => new Date(iso + "T00:00:00Z");
const format = (d, opts) =>
  opts
    ? d.toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" })
    : d.toISOString().slice(0, 10).split("-").reverse().join("-");
const eraDate = (value) => value.split("-").map((v) => v.padStart(2, "0")).join("-");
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
async function load() {
  const chosen = $("year").value;
  const next = await read(chosen + "/calendar.json");
  const raw = await (await fetch(chosen + "/complete.ics")).text();
  const blocks = raw.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g);
  if (blocks?.length !== next.events.length) throw Error("Calendar mismatch");
  next.single = {};
  for (const event of next.events) {
    const block = blocks.find((b) =>
      b.includes("UID:" + chosen + "-" + event.id + "@"),
    );
    if (!block) throw Error(event.id);
    next.single[event.id] = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//arsxd//Kerala Holidays//EN",
      block,
      "END:VCALENDAR",
      "",
    ].join("\r\n");
  }
  if (chosen !== $("year").value) return;
  year = chosen;
  data = next;
  $("edition").textContent = year;
  $("pdf").hidden = year !== "2027";
  $("citation").textContent = data.source;
  $("gazette").href = data.qr_url;
  $("json").href = year + "/calendar.json";
  $("month").value = $("search").value = "";
  render();
  plan();
}
function render() {
  if (!data) return;
  const key = $("type").value;
  selected = data.events.filter((e) => kinds[key].includes(e.id[0]));
  $("scope").textContent =
    selected.length + " " + label().toLowerCase() + " · All-day events";
  $("download").href = year + "/" + key + ".ics";
  $("download").querySelector("span").textContent = "Download " + year;
  $("csv").href = year + "/" + key + ".csv";
  const query = $("search").value.trim().toLowerCase();
  const matches = selected.filter(
    (e) =>
      e.date.slice(5, 7).startsWith($("month").value) &&
      [e.name, e.weekday, e.category, e.eligibility, e.date, format(date(e.date))]
        .join(" ")
        .toLowerCase()
        .includes(query),
  );
  $("count").textContent = matches.length + " of " + selected.length + " dates";
  objectURLs.forEach((url) => URL.revokeObjectURL(url));
  objectURLs = [];
  $("list").replaceChildren();
  for (const e of matches) {
    const row = document.createElement("div");
    row.className = "row";
    const d = date(e.date);
    row.innerHTML =
      "<time>" +
      format(d) +
      "</time><div><strong>" +
      safe(e.name) +
      "</strong><small>" +
      e.weekday +
      " · " +
      e.category +
      (e.moon_dependent ? ' · <span class="warn">Moon-dependent</span>' : "") +
      '</small></div><a><svg viewBox="0 0 24 24"><path d="M4 5h16v16H4zM8 2v6m8-6v6M4 10h16m-8 3v6m-3-3h6"/></svg></a>';
    row.querySelector("time").dateTime = e.date;
    const more = document.createElement("small");
    more.textContent =
      e.eligibility ||
      (e.malayalam ? "Malayalam " + eraDate(e.malayalam) + " · Saka " + eraDate(e.saka) : "");
    row.querySelector("div").append(more);
    const a = row.querySelector("a");
    a.download = format(d) + "-" + e.id + ".ics";
    a.title = "Add " + e.name + " to calendar (.ics)";
    a.setAttribute("aria-label", a.title);
    a.href = URL.createObjectURL(
      new Blob([data.single[e.id]], { type: "text/calendar;charset=utf-8" }),
    );
    objectURLs.push(a.href);
    $("list").append(row);
  }
  if (!matches.length)
    $("list").innerHTML =
      "<p>No dates match. Try another month or clear the search.</p>";
}
function subscribe() {
  $("heading").textContent = "Add to calendar";
  const key = $("type").value;
  const url = base + "feeds/" + key + ".ics";
  $("body").innerHTML =
    "<p>" +
    safe(label()) +
    " · " +
    selected.length +
    " dates in " +
    year +
    ". Includes the whole calendar, regardless of search or month.</p>" +
    "<strong>Subscribe for all years</strong><small>Includes " +
    Object.keys(years).join(", ") +
    ". Future years appear here once we add the published dates. Refresh timing depends on your app.</small>" +
    '<a class="button primary" href="' +
    url.replace("https:", "webcal:") +
    '">Subscribe in Apple Calendar</a>' +
    '<input aria-label="Subscription URL" readonly value="' +
    url +
    '"><button id="copy">Copy subscription link</button>' +
    '<details><summary>Google Calendar</summary>Copy the link. On a computer, open <a href="https://calendar.google.com/calendar/u/0/r/settings/addbyurl" target="_blank" rel="noopener">Google Calendar</a> → Other calendars → + → From URL. Paste the address and select Add calendar.</details>' +
    '<details><summary>Outlook</summary>Copy the link. In <a href="https://outlook.live.com/calendar/">Outlook on the web</a>, choose Add calendar → Subscribe from web. Paste the address, name the calendar and select Import.</details>' +
    "<details><summary>Apple Calendar manual setup</summary>On iPhone, open Calendars → Add Calendar → Add Subscription Calendar. On Mac, use File → New Calendar Subscription. Paste the link.</details>" +
    '<a class="button" download href="' +
    year +
    "/" +
    key +
    '.ics">Download ' +
    year +
    " only (.ics)</a><small>One-time copy. Choose either download or subscription to avoid duplicates.</small>";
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
  const named = data.events.filter((e) => "PW".includes(e.id[0]));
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
    " named dates for " +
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
  await load();
  $("year").onchange = () => load().catch(failed);
  $("search").oninput = $("month").onchange = $("type").onchange = render;
  $("weekend").onchange = $("budget").onchange = plan;
  $("subscribe").onclick = $("addSet").onclick = subscribe;
}
init().catch(failed);
