import { useState, useEffect, useMemo } from "react";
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
const pretty = (iso) => iso.split("-").reverse().join("-");
function Pair({ name, children }) {
  return (
    <div className="pair">
      <span>{name}</span>
      <strong>{children}</strong>
    </div>
  );
}
function Panel({ name, summary, children }) {
  const [open, save] = useSetting(name, "no");
  return (
    <details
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
  const [now, setNow] = useState(Date.now);
  const [message, notify] = useState("");
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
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
  const nextPrayer =
    today && prayers.find((p) => a.solar[p.toLowerCase()] > now);
  const minutes =
    nextPrayer && Math.ceil((a.solar[nextPrayer.toLowerCase()] - now) / 60000);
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
            <strong>{e.short_name || e.name}</strong>
            <small lang="ml">{e.malayalam_name}</small>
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
              {next.short_name || next.name} {next.moon_dependent ? "☾" : ""}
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
        <Panel name="Panchangam" summary={a.star}>
          <Pair name="Nakshatram">{a.star}</Pair>
          <Pair name="Tithi">{a.tithi}</Pair>
          <Pair name="Rahu Kalam">{a.rahu}</Pair>
          <small>
            Star and Tithi at sunrise. Approximate Lahiri calculation. Local
            almanacs may differ.
          </small>
        </Panel>
        <Panel
          name="Prayer times"
          summary={
            nextPrayer
              ? nextPrayer + " · " + time(a.solar[nextPrayer.toLowerCase()])
              : "നമസ്കാര സമയം"
          }
        >
          {nextPrayer && (
            <small>
              {nextPrayer} in{" "}
              {Math.floor(minutes / 60) > 0
                ? Math.floor(minutes / 60) + " h "
                : ""}
              {minutes % 60} min
            </small>
          )}
          {prayers.map((p) => (
            <Pair key={p} name={p}>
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
