import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createCalendar, fromPublished } from "./core.js";
import { ask } from "./smart.js";

const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const data = fromPublished({
  calendar: json("2027/calendar.json"), bank: json("2027/bank.json"), hijri: json("data/hijri.json"),
  extra: json("data/extra-holidays.json"), next: json("2028/calendar.json"),
});
const P = createCalendar(data);
Object.defineProperty(P, "today", { get: () => "2026-12-30" }); // a Wednesday

const cases = [
  ["is tomorrow a holiday?", /No, government offices are open/, "2026-12-31"],
  ["നാളെ അവധിയുണ്ടോ?", /No, government offices are open/, "2026-12-31"],
  ["naale bank open", /No, banks are open/, "2026-12-31"],
  ["next holiday", /Mannam Jayanthi/, "2027-01-02"],
  ["അടുത്ത അവധി", /Mannam Jayanthi/, "2027-01-02"],
  ["next bank holiday", /Mannam Jayanthi/, "2027-01-02"],
  ["when is onam", /Thiruvonam/, "2027-09-12"],
  ["ഓണം എന്നാണ്", /Thiruvonam/, "2027-09-12"],
  ["days until christmas", /Christmas is in 360 days/, "2027-12-25"],
  ["chrismas", /Christmas/, "2027-12-25"],
  ["deepawali", /Deepavali/, "2027-10-28"],
  ["good friday", /Good Friday/, "2027-03-26"],
  ["ദുഃഖവെള്ളി", /Good Friday/, "2027-03-26"],
  ["may day", /May Day/, "2027-05-01"],
  ["is bank open on vishu", /Vishu/, "2027-04-15"],
  ["holidays in september", /in September 2027/],
  ["സെപ്റ്റംബർ അവധികൾ", /in September 2027/],
  ["bank holidays in may", /2 bank holidays in May 2027/],
  ["next month holidays", /in January 2027/],
  ["friday", /./, "2027-01-01"],
  ["holiday on friday?", /open/, "2027-01-01"],
  ["today star", /Uthram star/, "2026-12-30"],
  ["ഇന്നത്തെ നക്ഷത്രം", /Uthram star/, "2026-12-30"],
  ["rahu kalam tomorrow", /Rahu Kalam/, "2026-12-31"],
  ["asr time kozhikode", /^Asr 3:/, "2026-12-30"],
  ["നാളെ സുബ്ഹ്", /^Fajr 5:/, "2026-12-31"],
  ["sunrise", /^Sunrise 6:/, "2026-12-30"],
  ["hijri date today", /Rajab/, "2026-12-30"],
  ["malayalam date 15 may", /./],
  ["is 15 august a holiday", /Yes, government offices are closed/, "2027-08-15"],
  ["മേയ് 1 അവധിയാണോ", /അവധി|closed/, "2027-05-01"],
  ["15/5", /Edavam|Medam/, "2027-05-15"],
  ["in 10 days", /./, "2027-01-09"],
  ["long weekend", /long breaks/],
  ["second saturday", /second Saturday/, "2027-01-09"],
  ["birth star finder", /Birth star/],
  ["convert date", /converter/],
];

test("questions in English, Malayalam and Manglish get the right answer", () => {
  for (const [query, head, iso] of cases) {
    const { answer } = ask(P, data, query);
    assert.ok(answer, `no answer: ${query}`);
    assert.match(answer.head.en, head, query);
    if (iso) assert.equal(answer.iso, iso, query);
    assert.ok(answer.head.ml, query);
  }
});

test("names without a question still list matches", () => {
  assert.ok(ask(P, data, "chingam").results.length);
  assert.ok(ask(P, data, "uthram").results.length);
  assert.deepEqual(ask(P, data, "qqqqzz"), { answer: null, results: [] });
  assert.deepEqual(ask(P, data, "  "), { answer: null, results: [] });
});
