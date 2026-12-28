// The app must agree with the published feeds.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createCalendar, fromPublished, FIRST, LAST, shift, towns } from "./core.js";
import { almanac } from "../almanac.mjs";

const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const data = fromPublished({
  calendar: json("2027/calendar.json"),
  bank: json("2027/bank.json"),
  hijri: json("data/hijri.json"),
  extra: json("data/extra-holidays.json"),
});
const P = createCalendar(data);
const icsDays = (p) =>
  [...readFileSync(p, "utf8").matchAll(/DTSTART;VALUE=DATE:(\d{4})(\d\d)(\d\d)/g)].map(([, y, m, d]) => `${y}-${m}-${d}`);
const year = (from = "2027-01-01", to = "2027-12-31") => {
  const out = [];
  for (let d = from; d <= to; d = shift(d, 1)) out.push(d);
  return out;
};

test("office closures match the office feed", () => {
  assert.deepEqual(year().filter(P.officeClosed), icsDays("2027/office.ics").sort());
});

test("bank closures match the bank feed", () => {
  assert.deepEqual(year().filter(P.bankClosed), icsDays("2027/bank.ics").sort());
});

test("every Hijri month has 29 or 30 days", () => {
  const starts = data.hijri.map((h) => h.start);
  for (let i = 1; i < starts.length; i++) assert.ok([29, 30].includes(P.daysUntil(starts[i - 1], starts[i])), starts[i]);
  assert.ok(starts[0] <= FIRST && starts.at(-1) > LAST);
});

test("Hijri dates follow the announced month and the holiday list", () => {
  assert.deepEqual(P.alt("2026-12-28", "hijri", "en"), { day: 19, month: "Rajab", year: "1448", source: "qazi" });
  assert.equal(P.alt("2027-03-10", "hijri", "en").day, 1);
  assert.equal(P.alt("2027-05-17", "hijri", "en").day, 10);
});

test("Saka date matches the government list", () => {
  assert.deepEqual(P.alt("2027-01-02", "indian", "en"), { day: 12, month: "Pausha", year: "1948" });
});

test("Malayalam dates match the government list", () => {
  for (const e of json("2027/calendar.json").events.filter((e) => e.malayalam)) {
    const [day, , year] = e.malayalam.split("-").map(Number);
    const got = P.alt(e.date, "malayalam", "en");
    assert.deepEqual([got.day, got.year], [day, year], e.date);
  }
});

test("Rahu Kalam agrees with the almanac in every town", () => {
  for (const town of Object.keys(towns)) {
    P.setTown(town);
    for (const iso of ["2026-12-28", "2027-06-21"]) {
      const want = almanac(iso, town).rahuWindow.map(P.istMinutes);
      P.kalams(P.day(iso)).rahu.forEach((v, i) => assert.ok(Math.abs(v - want[i]) <= 1, `${town} ${iso}`));
    }
  }
  P.setTown("Thiruvananthapuram");
});

test("long breaks start and end on days off and need at most two leave days", () => {
  const breaks = P.longBreaks(2027);
  assert.ok(breaks.length > 0);
  for (const b of breaks) {
    assert.ok(P.officeClosed(b.from) && P.officeClosed(b.to) && b.leave.length <= 2);
  }
});
