import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { NE } from "../src/lib/ne.ts";
import { requestEmail, stepEmail } from "../src/lib/emails.ts";
import { nextOffer } from "../src/lib/offers.ts";
import { salesSummary } from "../src/lib/sales.ts";
import { productJsonLd } from "../src/lib/seo.ts";
import { hashPassword, passwordMatches } from "../src/lib/password.ts";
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

test("product data for Google: stock, stars, and no way out of the script tag", () => {
  const p = { _id: "1", name: "</script><b>", description: "d", price: 900, image: "/a.jpg", stock: 0 };
  const text = productJsonLd(p, [{ rating: 5 }, { rating: 4 }]);
  assert.ok(!text.includes("<"));
  const data = JSON.parse(text);
  assert.equal(data.name, p.name);
  assert.match(data.offers.availability, /OutOfStock$/);
  assert.deepEqual([data.aggregateRating.ratingValue, data.aggregateRating.reviewCount], [4.5, 2]);
  assert.equal(JSON.parse(productJsonLd({ ...p, stock: 1 }, [])).aggregateRating, undefined);
});

test("passwords are stored salted and only the right one matches", () => {
  const stored = hashPassword("correct horse");
  assert.ok(!stored.includes("correct horse"));
  assert.notEqual(stored, hashPassword("correct horse"));
  assert.ok(passwordMatches("correct horse", stored));
  assert.ok(!passwordMatches("wrong horse", stored));
});

test("every translated text has Nepali with the same placeholders", () => {
  const holes = (s) => (s.match(/\{\w+\}/g) ?? []).sort();
  for (const [en, ne] of Object.entries(NE)) assert.deepEqual(holes(ne), holes(en), en);

  const files = readdirSync("src", { recursive: true }).filter((f) => f.endsWith(".tsx"));
  for (const file of files) {
    const code = readFileSync(`src/${file}`, "utf8");
    const used = [...code.matchAll(/\bt\("([^"]+)"|<T>([^<{]+)<\/T>/g)].map((m) => m[1] ?? m[2]);
    for (const text of used) assert.ok(NE[text], `${file}: no Nepali for "${text}"`);
  }
});

test("emails escape what people typed and never repeat a web address as a name", () => {
  const order = { _id: "1", customerName: "Sita Rai", status: "shipped", totalAmount: 0, items: [{ productName: "<b>Mug</b>", quantity: 1, price: 0 }] };
  const mail = stepEmail(order, "shipped");
  assert.match(mail.html, /Hi Sita,/);
  assert.match(mail.html, /&lt;b&gt;Mug/);
  assert.ok(!mail.html.includes("<b>Mug"));
  assert.match(mail.text, /Price on request/);
  assert.ok(!requestEmail("evil.example/win now").html.includes("evil"));
  assert.equal(stepEmail(order, "pending"), null);
});

test("offers go out in their own days, never during an order, and never too often", () => {
  const now = new Date("2027-01-31T13:15:00Z");
  const ago = (days) => new Date(now.getTime() - days * 86_400_000);
  const kind = (person, orders = [], reviewed = []) => nextOffer({ createdAt: ago(200), ...person }, orders, reviewed, now)?.kind;
  const done = (days, deliveredAt) => ({ _id: "o1", status: "completed", createdAt: ago(days), deliveredAt, items: [{ productId: "p1" }] });
  assert.equal(kind({ createdAt: ago(1) }), undefined);
  assert.equal(kind({ createdAt: ago(2) }), "discount");
  assert.equal(kind({ createdAt: ago(8) }), "custom");
  assert.equal(kind({ createdAt: ago(20) }), undefined);
  assert.equal(kind({ createdAt: ago(8), offersSent: [{ key: "discount", at: ago(2) }] }), undefined, "3 days apart");
  assert.equal(kind({ createdAt: ago(8), offersSent: Array.from({ length: 6 }, (_, i) => ({ key: `x${i}`, at: ago(5 + i) })) }), undefined, "6 a month");
  assert.equal(kind({ bag: ["p1"], bagAt: ago(1) }), "bag");
  assert.equal(kind({ bag: ["p1"], bagAt: ago(1) }, [{ ...done(0), createdAt: ago(0.5) }]), undefined, "ordered since");
  assert.equal(kind({ bag: ["p1"], bagAt: ago(1) }, [{ ...done(3), status: "shipped" }]), undefined, "order on its way");
  assert.equal(kind({}, [done(9, ago(5))]), "review");
  assert.equal(kind({}, [done(9, ago(5))], ["p1"]), undefined, "already reviewed");
  assert.equal(kind({}, [done(35, ago(30))]), "match");
  assert.equal(kind({}, [done(95, ago(90))]), "miss");
  assert.equal(kind({ offersSent: [{ key: "miss", at: ago(100) }] }, [done(300, ago(290))]), undefined, "one time only");
});
