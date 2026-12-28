import assert from "node:assert/strict";
import test from "node:test";
import { sendFeedback } from "./feedback.js";

const reply = (body, ok = true) => async (url, options) => {
  reply.last = { url, sent: JSON.parse(options.body) };
  return { ok, json: async () => body };
};

test("a message is posted with the key and reports success", async (t) => {
  t.mock.method(globalThis, "fetch", reply({ success: true }));
  assert.equal(await sendFeedback({ message: "x".repeat(3000), about: "2027-09-12" }, "k"), true);
  assert.equal(reply.last.sent.access_key, "k");
  assert.equal(reply.last.sent.message.length, 2000);
  assert.match(reply.last.sent.subject, /2027-09-12/);
});

test("a rejected message is reported as not sent", async (t) => {
  t.mock.method(globalThis, "fetch", reply({ success: false }));
  assert.equal(await sendFeedback({ message: "hi" }, "k"), false);
});

test("a filled trap field sends nothing", async (t) => {
  const fetched = t.mock.method(globalThis, "fetch", reply({ success: true }));
  assert.equal(await sendFeedback({ message: "spam", trap: "on" }, "k"), true);
  assert.equal(fetched.mock.callCount(), 0);
});
