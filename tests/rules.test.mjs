import { test } from "node:test";
import assert from "node:assert/strict";
import { salesSummary } from "../src/lib/sales.ts";
import { customerWhatsApp, options, photosFor } from "../src/lib/shop.ts";
import { clientIp, emailKey, phoneKey, signedUpEmail, signupToken } from "../src/lib/signup.ts";

test("order option label", () => {
  assert.equal(options("Black", "M"), " (Black, M)");
  assert.equal(options(undefined, "M"), " (M)");
  assert.equal(options(), "");
});

test("a colour shows its own photos, else the general ones", () => {
  const p = { image: "main", images: ["extra"], colors: [{ name: "Red", images: ["red"] }, { name: "Blue", images: [] }] };
  assert.deepEqual(photosFor(p, "Red"), ["red"]);
  assert.deepEqual(photosFor(p, "Blue"), ["main", "extra"]);
  assert.deepEqual(photosFor({ image: "main" }), ["main"]);
});

test("WhatsApp link adds Nepal's code to a local mobile only", () => {
  assert.match(customerWhatsApp("981-5914361", "hi"), /wa\.me\/9779815914361\?/);
  assert.match(customerWhatsApp("+977 981 5914361", "hi"), /wa\.me\/9779815914361\?/);
});

test("the same person is recognised however they type it", () => {
  assert.equal(emailKey(" Ram.K+x@GoogleMail.com "), "ramk@gmail.com");
  assert.equal(emailKey("nonsense"), null);
  assert.equal(emailKey("a@x.co,b@y.co"), null);
  assert.equal(emailKey("friend,b@y.co"), null);
  assert.equal(phoneKey("+977 981-5914361"), "9815914361");
  assert.equal(phoneKey("12345"), null);
});

test("IPv6 counts by home, and a made-up value counts as none", () => {
  process.env.IP_HEADER = "x-ip";
  assert.equal(clientIp(new Headers({ "x-ip": "2001:db8:1:2:aaaa::1" })), "2001:db8:1:2::/64");
  assert.equal(clientIp(new Headers({ "x-ip": "junk" })), null);
});

test("a signup cookie cannot be forged", () => {
  process.env.BONUS_SECRET = "test";
  const token = signupToken("a@b.co");
  assert.equal(signedUpEmail(token), "a@b.co");
  assert.equal(signedUpEmail(`${token}0`), null);
});

test("sales count money in, by Nepal's day", () => {
  const item = (productName, quantity) => [{ productId: productName[0], productName, quantity }];
  const orders = [
    { createdAt: "2026-12-23T20:00:00Z", status: "processing", paid: true, totalAmount: 100, items: item("Mug (Red)", 2) },
    { createdAt: "2026-12-02T06:00:00Z", status: "completed", totalAmount: 50, items: item("Tee", 1) },
    { createdAt: "2026-12-24T06:00:00Z", status: "pending", totalAmount: 999, items: item("Tee", 9) },
    { createdAt: "2026-12-24T06:00:00Z", status: "cancelled", paid: true, totalAmount: 999, items: item("Tee", 9) },
  ];
  const s = salesSummary(orders, new Date("2026-12-24T06:00:00Z"));
  assert.deepEqual([s.today, s.month], [100, 150]);
  assert.deepEqual(s.best, [{ name: "Mug", quantity: 2 }, { name: "Tee", quantity: 1 }]);
});
