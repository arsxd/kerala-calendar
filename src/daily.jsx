import { useState, useEffect, useMemo, useRef } from "react";
import {
  almanac,
  dayMs,
  era,
  malayalam,
  shift,
  time,
  todayIST,
  towns,
} from "./almanac.mjs";

function useSetting(key, fallback) {
  const name = "kerala." + key;
  const [value, set] = useState(() => {
    try {
      return localStorage.getItem(name) || fallback;
    } catch {
      return fallback;
    }
  });
  return [
    value,
    (v) => {
      set(v);
      try {
        localStorage.setItem(name, v);
      } catch {
        /* Storage is optional. */
      }
    },
  ];
}
const prayers = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
function useClock() {
  const [now, update] = useState(Date.now);
  useEffect(() => {
    const refresh = () => update(Date.now());
    const timer = setInterval(refresh, 10000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return now;
}

function upcomingPrayer(solar, now, iso, town, asr) {
  const name = prayers.find((p) => solar[p.toLowerCase()] > now);
  const at = name
    ? solar[name.toLowerCase()]
    : almanac(shift(iso, 1), town, asr === "Hanafi").solar.fajr;
  const minutes = Math.ceil((at - now) / 60000);
  const hours = Math.floor(minutes / 60);
  return {
    name,
    when: (name || "Fajr tomorrow") + " · " + time(at),
    remaining: "in " + (hours ? hours + "h " : "") + (minutes % 60) + "m",
  };
}

export function TodayPreview({ onOpen }) {
  const [saved, setTown] = useSetting("town", "Thiruvananthapuram");
  const town = Object.hasOwn(towns, saved) ? saved : "Thiruvananthapuram";
  const [asr] = useSetting("asr", "Shafi");
  const [panch, setPanch] = useSetting("preview.panchangam", "yes");
  const [prayer, setPrayer] = useSetting("preview.prayer", "yes");
  const now = useClock();
  const iso = todayIST();
  const { solar, rahu, rahuWindow, star, tithi, phase } = useMemo(
    () => almanac(iso, town, asr === "Hanafi"),
    [iso, town, asr],
  );
  const next = prayer === "yes" && upcomingPrayer(solar, now, iso, town, asr);
  const arrow = (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
  return (
    <section className="today-strip" aria-label="Today in Kerala">
      <div className="strip-heading">
        <h2>
          Today <time dateTime={iso}>{pretty(iso)}</time>
        </h2>
        <label>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>
          <select
            aria-label="Town for local times"
            value={town}
            onChange={(e) => setTown(e.target.value)}
          >
            {Object.keys(towns).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <button
          aria-label="Customize today"
          title="Customize today"
          popoverTarget="customize"
        >
          <svg viewBox="0 0 24 24">
            <path d="M3 7h5m4 0h9M3 17h10m4 0h4" />
            <circle cx="10" cy="7" r="2" />
            <circle cx="15" cy="17" r="2" />
          </svg>
        </button>
        <div popover="auto" id="customize">
          <h3>Show on the homepage</h3>
          <label>
            <input
              type="checkbox"
              checked={panch === "yes"}
              onChange={(e) => setPanch(e.target.checked ? "yes" : "no")}
            />{" "}
            Panchangam
          </label>
          <label>
            <input
              type="checkbox"
              checked={prayer === "yes"}
              onChange={(e) => setPrayer(e.target.checked ? "yes" : "no")}
            />{" "}
            Islamic prayer time
          </label>
          <button popoverTarget="customize" popoverTargetAction="hide">
            Done
          </button>
        </div>
      </div>
      <div className="strip-items">
        <button className="daylight" onClick={() => onOpen(null)}>
          <span>
            <small>Sunrise</small>
            {time(solar.sunrise)}
          </span>
          <span>
            <small>Sunset</small>
            {time(solar.sunset)}
          </span>
          <span>
            <small>Moon</small>
            {phase}
          </span>
        </button>
        {panch === "yes" && (
          <button className="panch-link" onClick={() => onOpen("panchangam")}>
            <span>
              <small>
                Panchangam · Rahu Kalam
                {now >= rahuWindow[0] && now < rahuWindow[1] && " · Now"}
              </small>
              {rahu}
              <small>
                <span lang="ml">{star}</span> · {tithi}
              </small>
            </span>
            {arrow}
          </button>
        )}
        {next && (
          <button className="prayer-link" onClick={() => onOpen("prayer")}>
            <span>
              <small>Islamic prayer time</small>
              {next.when}
              <small>Next prayer {next.remaining}</small>
            </span>
            {arrow}
          </button>
        )}
      </div>
    </section>
  );
}
const pretty = (iso) => iso.split("-").reverse().join("-");
function Pair({ name, children, active }) {
  return (
    <div className="pair" data-next={active || undefined}>
      <span>{name}</span>
      <strong>{children}</strong>
    </div>
  );
}
function Panel({ name, summary, children, reveal }) {
  const [open, save] = useSetting(name, "no");
  const panel = useRef(null);
  useEffect(() => {
    if (!reveal) return;
    panel.current.open = true;
    panel.current.querySelector("summary").focus({ preventScroll: true });
    panel.current.closest("section").scrollIntoView({ block: "start" });
  }, [reveal]);
  return (
    <details
      ref={panel}
      open={open === "yes"}
      onToggle={(e) => save(e.currentTarget.open ? "yes" : "no")}
    >
      <summary>
        {name}
        <span>{summary}</span>
      </summary>
      {children}
    </details>
  );
}
export function Daily({
  focusPanel,
  preferML,
  siteUrl,
  iso,
  go,
  all,
  banks,
  available,
  returnToMonth,
  download,
}) {
  const [place, savePlace] = useSetting("town", "Thiruvananthapuram");
  const town = Object.hasOwn(towns, place) ? place : "Thiruvananthapuram";
  const [asr, setAsr] = useSetting("asr", "Shafi");
  const now = useClock();
  const [message, notify] = useState("");
  useEffect(() => notify(""), [iso]);
  const ml = useMemo(() => malayalam(iso), [iso]);
  const a = useMemo(
    () => almanac(iso, town, asr === "Hanafi"),
    [iso, town, asr],
  );
  const today = iso === todayIST(),
    tomorrow = shift(iso, 1);
  const named = all.filter((r) => "PWF".includes(r.id[0]));
  if (iso.startsWith("2026-12"))
    named.unshift({
      date: "2026-12-25",
      id: "X",
      name: "Christmas",
      malayalam_name: "ക്രിസ്മസ്",
    });
  const event = named.find((r) => r.date === iso);
  const restricted = all.find((r) => r.date === iso && r.id[0] === "R");
  const next = named.find((r) => r.date > iso);
  const distance = next && (Date.parse(next.date) - Date.parse(iso)) / dayMs;
  const prayer = today && upcomingPrayer(a.solar, now, iso, town, asr);
  const bankEvent = banks.find((e) => e.date === iso && !e.regular_closure);
  const status = (d, bank) => {
    // December 2026 bridge for launch. Kerala Government Diary 2026, pp. 181,183.
    if (d.startsWith("2026-12")) {
      const n = Number(d.slice(-2));
      return !new Date(d).getUTCDay() ||
        n === 12 ||
        n === 25 ||
        (bank && n === 26)
        ? "Closed"
        : "Working day";
    }
    if (!available(d, bank)) return "Unverified";
    const closed = (bank ? banks : all).find(
      (e) => e.date === d && (bank || "PWC".includes(e.id[0])),
    );
    return closed
      ? closed.moon_dependent
        ? "Tentative"
        : "Closed"
      : "Working day";
  };
  const share = async () => {
    const url = new URL(siteUrl);
    url.search = "?date=" + iso;
    try {
      if (navigator.share)
        await navigator.share({ title: "Kerala Calendar", url: url.href });
      else {
        await navigator.clipboard.writeText(url.href);
        notify("Link copied");
      }
    } catch (e) {
      if (e.name !== "AbortError") notify(url.href);
    }
  };
  return (
    <div className="day-layout">
      <section>
        <div className="day-nav">
          <button
            disabled={iso === "2026-12-01"}
            aria-label="Previous day"
            onClick={() => go(shift(iso, -1))}
          >
            ‹
          </button>
          <label>
            {new Date(iso).toLocaleDateString("en-GB", {
              weekday: "long",
              timeZone: "UTC",
            })}{" "}
            · {pretty(iso)}
            <input
              type="date"
              aria-label="Choose date"
              value={iso}
              min="2026-12-01"
              max="2028-12-31"
              onChange={(e) => go(e.target.value)}
            />
          </label>
          <button
            disabled={iso === "2028-12-31"}
            aria-label="Next day"
            onClick={() => go(tomorrow)}
          >
            ›
          </button>
        </div>
        <div className="day-meta">
          <strong lang="ml">
            {ml.day} {ml.name} {ml.year}
          </strong>
          {ml.approx && " (estimate)"}
          <small>
            {era(iso, "islamic-civil")} (approx.) · {era(iso, "indian")}
          </small>
        </div>
        {[event, restricted].filter(Boolean).map((e) => (
          <div className="day-event" key={e.id}>
            <strong>
              {(preferML && e.malayalam_name) || e.short_name || e.name}
            </strong>
            <small>
              {preferML && e.malayalam_name ? e.name : e.malayalam_name}
            </small>
            {e.moon_dependent && (
              <small>Date may change with moon sighting.</small>
            )}
            {e.eligibility && <small>Restricted · {e.eligibility}</small>}
            {e.id.startsWith("F") && (
              <small>Fixed date · Closure unverified</small>
            )}
            {e.id !== "X" && (
              <button onClick={() => download(e)}>Add holiday (.ics)</button>
            )}
          </div>
        ))}
        {bankEvent && !event && (
          <div className="day-event">
            <strong>{bankEvent.name}</strong>
            <small>Bank holiday</small>
            <button onClick={() => download(bankEvent)}>
              Add bank holiday (.ics)
            </button>
          </div>
        )}
        <table>
          <caption>Kerala closure schedule</caption>
          <thead>
            <tr>
              <th></th>
              <th>{today ? "Today" : "Selected day"}</th>
              <th>{today ? "Tomorrow" : "Next day"}</th>
            </tr>
          </thead>
          <tbody>
            {["Govt offices", "Banks"].map((name, i) => (
              <tr key={name}>
                <th>{name}</th>
                {[iso, tomorrow].map((d) => (
                  <td key={d} data-status={status(d, i)}>
                    {status(d, i)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <small>
          Statewide schedule only. Local orders and branch timings may differ.
        </small>
        {next && (
          <button className="upcoming" onClick={() => go(next.date)}>
            <small>
              {next.id[0] === "F" ? "Next fixed date" : "Next listed holiday"} ·{" "}
              {distance === 1 ? "Tomorrow" : distance + " days away"}
            </small>
            <strong>
              {(preferML && next.malayalam_name) ||
                next.short_name ||
                next.name}{" "}
              {next.moon_dependent ? "☾" : ""}
            </strong>{" "}
            · {pretty(next.date)} →
          </button>
        )}
        <div className="day-links">
          {!today && <button onClick={() => go(todayIST())}>Today</button>}
          {returnToMonth && <button onClick={returnToMonth}>View month</button>}
          <button onClick={share}>Share date</button>
          <small role="status">{message}</small>
        </div>
      </section>
      <section>
        <div className="place">
          <label htmlFor="place">Local times · IST</label>
          <select
            id="place"
            value={town}
            onChange={(e) => savePlace(e.target.value)}
          >
            {Object.keys(towns).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="sun">
          <span>
            Sunrise<strong>{time(a.solar.sunrise)}</strong>
          </span>
          <span>
            Sunset<strong>{time(a.solar.sunset)}</strong>
          </span>
          <span>
            Moon<strong>{a.phase}</strong>
          </span>
        </div>
        <Panel
          name="Panchangam"
          summary={a.star}
          reveal={focusPanel === "panchangam"}
        >
          <Pair name="Nakshatram">{a.star}</Pair>
          <Pair name="Tithi">{a.tithi}</Pair>
          <Pair name="Rahu Kalam">{a.rahu}</Pair>
          <small>
            Star and Tithi at sunrise. Approximate Lahiri calculation. Local
            almanacs may differ.
          </small>
        </Panel>
        <Panel
          name="Islamic prayer time"
          reveal={focusPanel === "prayer"}
          summary={
            prayer ? (
              <b className="prayer-badge">
                Next · {prayer.when} <em>{prayer.remaining}</em>
              </b>
            ) : (
              "നമസ്കാര സമയം"
            )
          }
        >
          {prayers.map((p) => (
            <Pair key={p} name={p} active={prayer && prayer.name === p}>
              {time(a.solar[p.toLowerCase()])}
            </Pair>
          ))}
          <Pair name="Qibla">{a.qibla}° from true north</Pair>
          <Pair name="Asr">
            <select
              aria-label="Asr convention"
              value={asr}
              onChange={(e) => setAsr(e.target.value)}
            >
              <option>Shafi</option>
              <option>Hanafi</option>
            </select>
          </Pair>
          <small>
            Karachi method (18°/18°), estimated for the city centre. Follow your
            mosque for local prayer and fasting times.
          </small>
          <MonthlyTimes month={iso.slice(0, 7)} town={town} asr={asr} />
        </Panel>
        <Panel name="Date sources">
          <p>
            Hijri dates use the civil calendar. Local moon sightings may differ.
            Saka dates use the Indian national calendar.
          </p>
          <p>
            <a href="https://gad.kerala.gov.in/sites/default/files/inline-files/diary2026.pdf#page=181">
              December 2026
            </a>{" "}
            · <a href="2027/">2027 government holidays</a> ·{" "}
            <a href="https://gad.kerala.gov.in/sites/default/files/inline-files/diary27.pdf#page=183">
              Bank holidays
            </a>{" "}
            ·{" "}
            <a href="https://github.com/arsxd/kerala-calendar#daily-calendar">
              Calculation notes
            </a>
          </p>
        </Panel>
      </section>
    </div>
  );
}

function MonthlyTimes({ month, town, asr }) {
  const [show, setShow] = useState(false);
  const rows = useMemo(() => {
    const list = [];
    if (show) {
      for (let d = month + "-01"; d.startsWith(month); d = shift(d, 1)) {
        const { solar } = almanac(d, town, asr === "Hanafi");
        list.push([
          d.slice(-2),
          ...["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"].map((k) =>
            new Date(solar[k].getTime() + 19800000).toISOString().slice(11, 16),
          ),
        ]);
      }
    }
    return list;
  }, [show, town, asr, month]);
  const title = new Date(month + "-01").toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    <details
      className="timetable"
      onToggle={(e) => setShow(e.currentTarget.open)}
    >
      <summary>Monthly timetable</summary>
      {show && (
        <div>
          <h3>
            {town} · {title}
          </h3>
          <small>24-hour IST · Karachi 18°/18° · {asr} Asr · Estimates</small>
          <button onClick={() => window.print()}>Print / Save PDF</button>
          <table>
            <thead>
              <tr>
                {["Day", "Fajr", "Rise", "Dhuhr", "Asr", "Maghrib", "Isha"].map(
                  (k) => (
                    <th key={k}>{k}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((v, i) => (
                    <td key={i}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}
