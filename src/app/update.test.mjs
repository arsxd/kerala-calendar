import assert from "node:assert/strict";
import test from "node:test";
import { buildOf, newerBuild } from "./update.js";

const page = (v) => `<link href="assets/app.css?v=aa"><script src="assets/app.js?v=${v}"></script>`;
const serve = (t, body, ok = true) => t.mock.method(globalThis, "fetch", async () => ({ ok, text: async () => body }));

test("a different build is reported", async (t) => {
  serve(t, page("22"));
  assert.equal(await newerBuild(buildOf(page("11"))), buildOf(page("22")));
});

test("the same build, a failed request or no connection reports nothing", async (t) => {
  serve(t, page("11"));
  assert.equal(await newerBuild(buildOf(page("11"))), "");
  serve(t, "Not found", false);
  assert.equal(await newerBuild(buildOf(page("11"))), "");
  t.mock.method(globalThis, "fetch", async () => { throw Error("offline"); });
  assert.equal(await newerBuild(buildOf(page("11"))), "");
});
