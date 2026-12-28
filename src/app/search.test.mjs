import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createCalendar, fromPublished } from "./core.js";
import { fold, parseDate, search } from "./search.js";

const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const data = fromPublished({
  calendar: json("2027/calendar.json"), bank: json("2027/bank.json"),
  hijri: json("data/hijri.json"), extra: json("data/extra-holidays.json"),
});
const P = createCalendar(data);
Object.defineProperty(P, "today", { get: () => "2026-12-29" });
const dates = (q) => search(P, data, q).map((r) => r.iso);

test("Onam finds Thiruvonam in both languages and common spellings", () => {
  for (const q of ["onam", "Onam", "ഓണം", "thiruvonam", "tiruvonam", "തിരുവോണം"]) assert.ok(dates(q).includes("2027-09-12"), q);
});

test("holidays are found by their other names", () => {
  assert.ok(dates("eid").includes("2027-03-10") && dates("eid").includes("2027-05-17"));
  assert.ok(dates("ചെറിയ പെരുന്നാൾ").includes("2027-03-10"));
  assert.ok(dates("നബിദിനം").includes("2027-08-14"));
  assert.ok(dates("vishu").includes("2027-04-15"));
  assert.ok(dates("diwali").includes("2027-10-28"));
  assert.ok(dates("വിഷു").includes("2027-04-15"));
});

test("typed dates work in several forms", () => {
  for (const q of ["15 may", "May 15", "15/5", "15-05-2027", "മേയ് 15"]) assert.equal(parseDate(q, P), "2027-05-15", q);
  assert.equal(parseDate("31 april", P), null);
  assert.equal(parseDate("onam", P), null);
});

test("a Malayalam month gives the day it starts", () => {
  for (const q of ["chingam", "ചിങ്ങം 1"]) {
    const [r] = search(P, data, q).filter((x) => x.kind === "month");
    assert.equal(P.alt(r.iso, "malayalam", "en").day, 1, q);
    assert.equal(P.alt(r.iso, "malayalam", "en").month, "Chingam", q);
  }
});

test("a star name gives upcoming days with that star", () => {
  const hits = search(P, data, "Uthram").filter((r) => r.kind === "star");
  assert.equal(hits.length, 4);
  assert.equal(hits[0].iso, "2026-12-30");
});

test("nothing matches empty or unknown input", () => {
  assert.deepEqual(dates("   "), []);
  assert.deepEqual(dates("qqqq"), []);
  assert.equal(fold("Thiru-Vonam"), "tiruvonam");
});
