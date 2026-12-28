import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createCalendar, fromPublished } from "./core.js";
import { birthStar, fromMalayalam, toolScreen, TOOLS } from "./tools.js";

const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const data = fromPublished({
  calendar: json("2027/calendar.json"), bank: json("2027/bank.json"), hijri: json("data/hijri.json"),
  extra: json("data/extra-holidays.json"), next: json("2028/calendar.json"),
});
const P = createCalendar(data);

test("a Malayalam date converts back to the English date it came from", () => {
  const m = P.alt("2027-04-15", "malayalam", "ml");
  assert.ok(fromMalayalam(P, m.month, m.day).some((h) => h.iso === "2027-04-15"));
});

test("a birth time narrows the day to one star", () => {
  assert.equal(birthStar("2000-01-01", "12:00").stars.length, 1);
  assert.ok(birthStar("2000-01-01", "").stars.length <= 2);
});

test("every tool draws in both languages without leaving the app", () => {
  for (const tool of TOOLS) for (const lang of ["ml", "en"]) {
    const S = { tool, lang, pm: [2027, 0], conv: { greg: "2027-01-01", month: "ധനു", day: 1 }, birth: { dob: "", tob: "" } };
    const html = toolScreen(P, S, { bankList: data.bankList, prayers: () => "", today: "2027-01-01" });
    assert.match(html, /data-back/);
    assert.doesNotMatch(html, /href=|undefined|NaN/, tool + lang);
  }
});
