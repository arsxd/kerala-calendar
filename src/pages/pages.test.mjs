import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { starAt, almanac } from "../almanac.mjs";

const page = (p) => readFileSync(p + "/index.html", "utf8");

test("search pages state the right answers without JavaScript", () => {
  assert.match(page("festivals/onam"), /Thiruvonam 2027 is on <strong>Sun, 12 September 2027/);
  assert.match(page("festivals/vishu"), /Vishu 2027 is on <strong>Thu, 15 April 2027/);
  assert.match(page("2027/bank-holidays"), /16 listed holidays/);
  assert.match(page("2027/september"), /First Onam[\s\S]*Thiruvonam/);
  assert.equal((page("prayer-times/kozhikode").match(/<tr data-day=/g) || []).length, 396);
});

test("birth star agrees with the daily calendar at sunrise", () => {
  const stars = "അശ്വതി ഭരണി കാർത്തിക രോഹിണി മകയിരം തിരുവാതിര പുണർതം പൂയം ആയില്യം മകം പൂരം ഉത്രം അത്തം ചിത്തിര ചോതി വിശാഖം അനിഴം തൃക്കേട്ട മൂലം പൂരാടം ഉത്രാടം തിരുവോണം അവിട്ടം ചതയം പൂരുരുട്ടാതി ഉത്രട്ടാതി രേവതി".split(" ");
  for (const iso of ["2026-12-01", "2026-12-25", "2027-06-15"]) {
    const a = almanac(iso, "Thiruvananthapuram");
    assert.equal(stars[starAt(a.solar.sunrise).index], a.star, iso);
  }
});
