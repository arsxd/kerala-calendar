import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { almanac, malayalam, shift, towns, era } from "./almanac.mjs";
const { events } = JSON.parse(readFileSync("2027/calendar.json"));
for (const row of events.filter((e) => e.malayalam)) {
  const ml = malayalam(row.date);
  assert.equal([ml.day, ml.month, ml.year].join("-"), row.malayalam);
}
for (let iso = "2027-01-01"; iso < "2028-01-01"; iso = shift(iso, 1)) {
  const ml = malayalam(iso);
  assert(ml.day >= 1 && ml.day <= 32 && ml.name);
  const next = malayalam(shift(iso, 1));
  assert(next.day === 1 || next.day === ml.day + 1);
  for (const town in towns) {
    const a = almanac(iso, town);
    assert(a.star && a.tithi && a.phase);
    const { fajr, sunrise, dhuhr, asr, maghrib, isha } = a.solar;
    assert(
      fajr < sunrise &&
        sunrise < dhuhr &&
        dhuhr < asr &&
        asr < maghrib &&
        maghrib < isha,
    );
  }
}
// Kerala district timetable at entemahall.com/prayer-times, 27 Dec 2026.
for (const [town, expected] of Object.entries({
  Thiruvananthapuram: [319, 394, 744, 943, 1092, 1167],
  Kozhikode: [328, 404, 749, 945, 1092, 1168],
})) {
  const { solar } = almanac("2026-12-27", town);
  const minutes = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"].map(
    (k) => (solar[k].getTime() / 60000 + 330) % 1440,
  );
  assert.deepEqual(minutes, expected);
  assert(almanac("2026-12-27", town, true).solar.asr > solar.asr);
}
assert.equal(almanac("2027-09-12", "Thiruvananthapuram").star, "തിരുവോണം");
assert.equal(shift("2028-02-28", 1), "2028-02-29");
assert.match(era("2027-01-26", "indian"), /1948/);
console.log(
  "28 published Malayalam dates, all 2027 town/day calculations and two prayer timetable samples passed",
);
