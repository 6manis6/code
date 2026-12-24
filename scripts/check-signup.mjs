// End-to-end check of the signup bonus and admin lock. It writes data: use a throwaway database only.
// Start the site with:  MONGODB_URI=<throwaway> ADMIN_USERNAME=check ADMIN_PASSWORD=check-pass BONUS_SECRET=check
//   IP_HEADER=x-test-ip SMTP_HOST=127.0.0.1 SMTP_PORT=2599 SMTP_USER=a@b.co SMTP_PASS=x
//   CRON_SECRET=check RESEND_API_KEY=check RESEND_API_URL=http://127.0.0.1:2600 npm start
// then:  MONGODB_URI=<the same throwaway> node scripts/check-signup.mjs   (another port: BASE=http://localhost:3100)
import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import mongoose from "mongoose";

const BASE = process.env.BASE || "http://localhost:3000";
const sent = []; // every email, whole
const subjects = () => sent.splice(0).map((m) => m.match(/^Subject: (.*)$/m)[1].trim()).sort();
const smtp = net.createServer((socket) => {
  let data = false;
  let mail = "";
  socket.write("220 check\r\n");
  socket.on("data", (chunk) => {
    const text = chunk.toString();
    if (data) {
      mail += text;
      if (mail.endsWith("\r\n.\r\n")) { data = false; sent.push(mail); mail = ""; socket.write("250 ok\r\n"); }
    } else if (/^EHLO/i.test(text)) socket.write("250-check\r\n250 AUTH PLAIN LOGIN\r\n");
    else if (/^AUTH/i.test(text)) socket.write("235 ok\r\n");
    else if (/^DATA/i.test(text)) { data = true; socket.write("354 go\r\n"); }
    else if (/^QUIT/i.test(text)) socket.end("221 bye\r\n");
    else socket.write("250 ok\r\n");
  });
});
await new Promise((done) => smtp.listen(2599, done));

// stands in for Resend's contact list
const contacts = new Map();
const resend = http.createServer(async (req, res) => {
  let text = "";
  for await (const chunk of req) text += chunk;
  const body = text && JSON.parse(text);
  const email = decodeURIComponent(req.url.split("/")[2] ?? "") || body.email;
  if (req.method === "GET") return res.end(JSON.stringify({ has_more: false, data: [...contacts.values()] }));
  if (req.method === "PATCH" && !contacts.has(email)) return res.writeHead(404).end("{}");
  contacts.set(email, { id: email, email, ...contacts.get(email), ...body });
  res.end("{}");
});
await new Promise((done) => resend.listen(2600, done));

async function call(path, { method = "POST", body, ip, cookie, auth } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { "content-type": "application/json", ...(ip && { "x-test-ip": ip }), ...(cookie && { cookie }), ...(auth && { authorization: auth }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, cookie: res.headers.get("set-cookie")?.split(";")[0], ...(await res.json()) };
}

async function signUp(email, ip) {
  sent.length = 0;
  assert.equal((await call("/api/signup", { body: { email }, ip })).status, 200, `code for ${email}`);
  const code = sent.pop().match(/Your code is (\d{6})/)[1];
  const wrong = code === "000000" ? "111111" : "000000";
  assert.equal((await call("/api/signup", { body: { email, code: wrong }, ip })).status, 400);
  const res = await call("/api/signup", { body: { email, code }, ip });
  assert.equal(res.status, 200);
  return res.cookie;
}

// admin lock
for (const [method, path] of [["GET", "/api/orders"], ["GET", "/api/contact"], ["POST", "/api/products"], ["PUT", "/api/banner"], ["DELETE", "/api/orders/x"], ["POST", "/api/upload"]]) {
  assert.equal((await call(path, { method })).status, 401, `${method} ${path}`);
}
const admin = (await call("/api/admin/login", { body: { username: "check", password: "check-pass" } })).cookie;
const product = (await call("/api/products", { cookie: admin, body: { name: "Check mug", description: "x", price: 1000, originalPrice: 1000, image: "/kc.png", category: "mugs", stock: 100 } })).data;

const order = (email, phone, ip, cookie) =>
  call("/api/orders", {
    ip, cookie,
    body: { customerName: "Check", customerEmail: email, customerPhone: phone, district: "Jhapa", city: "Birtamod", wardNumber: "1", chowk: "x", payment: "Bank transfer", status: "completed", discount: 999, totalAmount: 1, items: [{ productId: product._id, quantity: 1 }] },
  }).then((res) => { assert.equal(res.status, 201, res.error); return res.data; });

const run = Date.now().toString().slice(-6);
const ip = (n) => `10.${Number(run.slice(0, 2))}.${Number(run.slice(2, 4))}.${n}`;
const phone = (n) => `98${run}0${n}`;

// no signup, no discount; the browser's total, discount and status are ignored
let o = await order(`plain${run}@x.co`, phone(1), ip(1));
assert.deepEqual([o.discount, o.totalAmount, o.status], [0, 1000, "pending"]);

// two orders at once from one signup get one discount
const first = await signUp(`ram.k${run}@gmail.com`, ip(2));
const both = await Promise.all([1, 2].map(() => order(`ramk${run}+a@gmail.com`, phone(2), ip(2), first)));
assert.deepEqual(both.map((x) => x.discount).sort(), [0, 100]);

// same phone, new email and IP
o = await order(`b${run}@x.co`, `+977 ${phone(2)}`, ip(3), await signUp(`b${run}@x.co`, ip(3)));
assert.equal(o.discount, 0, "repeat phone");
// same IP, new email and phone: phones on one mobile network often share an address
o = await order(`c${run}@x.co`, phone(3), ip(2), await signUp(`c${run}@x.co`, ip(2)));
assert.equal(o.discount, 100, "shared IP");
// an email that ordered before signing up
o = await order(`plain${run}@x.co`, phone(4), ip(4), await signUp(`plain${run}@x.co`, ip(4)));
assert.equal(o.discount, 0, "not a first order");
// signed up as one email, ordering as another; a forged cookie
const d = await signUp(`d${run}@x.co`, ip(5));
assert.equal((await order(`e${run}@x.co`, phone(5), ip(5), d)).discount, 0, "other email");
assert.equal((await order(`f${run}@x.co`, phone(6), ip(6), d.slice(0, -1) + "z")).discount, 0, "forged cookie");
// a clean new customer still gets it
assert.equal((await order(`g${run}@x.co`, phone(8), ip(8), await signUp(`g${run}@x.co`, ip(8)))).discount, 100);
// cancelling returns stock once, reopening takes it again, deleting an open order returns it
const stock = async () => (await call(`/api/products/${product._id}`, { method: "GET" })).data.stock;
const patch = (id, body) => call(`/api/orders/${id}`, { method: "PATCH", cookie: admin, body });
const before = await stock();
const held = await order(`h${run}@x.co`, phone(9), ip(9));
assert.equal(await stock(), before - 1);
await patch(held._id, { status: "cancelled" });
await patch(held._id, { status: "cancelled" });
assert.equal(await stock(), before, "cancel returns once");
await patch(held._id, { status: "processing" });
assert.equal(await stock(), before - 1, "reopen takes again");
assert.equal((await patch(held._id, { paid: true, note: "advance" })).data.paid, true);
assert.equal((await patch(held._id, { status: "nonsense" })).status, 400);
await call(`/api/orders/${held._id}`, { method: "DELETE", cookie: admin });
assert.equal(await stock(), before, "delete returns");

// a photo address that is not a link cannot fail the order, and both emails still go
await call(`/api/products/${product._id}`, { method: "PUT", cookie: admin, body: { image: "http://" } });
sent.length = 0;
await order(`k${run}@x.co`, phone(7), ip(7));
assert.deepEqual(subjects(), ["New order from Check", "We got your order"]);

// colours: saved with the product, required when ordering, written on the order with its photo
const tee = (await call("/api/products", { cookie: admin, body: { name: "Check tee", description: "x", price: 500, originalPrice: 600, image: "/kc.png", category: "clothing", stock: 5, images: ["/a.jpg"], colors: [{ name: "Red", images: ["/red.jpg"] }] } })).data;
const colored = (color) => call("/api/orders", { ip: ip(10), body: { customerName: "Check", customerEmail: `i${run}@x.co`, customerPhone: phone(9), district: "Jhapa", city: "Birtamod", wardNumber: "1", chowk: "x", payment: "Bank transfer", items: [{ productId: tee._id, size: "M", color, quantity: 1 }] } });
assert.equal((await colored(undefined)).status, 400, "colour required");
assert.equal((await colored("Blue")).status, 400, "unknown colour");
const red = (await colored("Red")).data.items[0];
assert.deepEqual([red.productName, red.productImage], ["Check tee (Red, M)", "/red.jpg"]);

// a refused order says why and leaves the stock alone
const tryOrder = (item, who = {}) => call("/api/orders", { ip: ip(20), body: { customerName: "Check", customerEmail: `j${run}@x.co`, customerPhone: "9811111111", district: "Jhapa", city: "Birtamod", wardNumber: "1", chowk: "x", payment: "Bank transfer", ...who, items: [{ productId: product._id, quantity: 1, ...item }] } });
const full = await stock();
assert.equal((await tryOrder({}, { customerPhone: "abc" })).status, 400, "phone");
assert.equal((await tryOrder({ quantity: 21 })).status, 400, "too many");
assert.equal((await tryOrder({ price: 900 })).status, 409, "old price");
assert.equal((await tryOrder({ productId: tee._id, color: "Red" })).status, 400, "size needed");
assert.equal(await stock(), full, "refused orders take nothing");
// a space after the id once took the stock and then failed
const spaced = await tryOrder({ productId: `${product._id} `, quantity: 2, price: 1000 });
assert.deepEqual([spaced.status, await stock()], [201, full - 2]);
// an edit that does not touch stock keeps it
await call(`/api/products/${product._id}`, { method: "PUT", cookie: admin, body: { name: "Check mug" } });
assert.equal(await stock(), full - 2);

// my orders: only the signed-in email's, without the private note
const mine = async (cookie) => call("/api/my-orders", { method: "GET", cookie });
assert.equal((await mine()).status, 401);
const own = await mine(first);
assert.equal(own.data.length, 2, "both orders, found under the dotted and +tag spellings");
assert.ok(own.data.every((x) => x.note === undefined && x.customerPhone === undefined));

// a WhatsApp sale typed by admin takes stock, and needs the login
const sale = { customerName: "W", customerPhone: "9800000000", items: [{ productId: product._id, quantity: 2 }], total: 1500, paid: true };
assert.equal((await call("/api/orders/manual", { body: sale })).status, 401);
const had = await stock();
const typed = await call("/api/orders/manual", { cookie: admin, body: sale });
assert.deepEqual([typed.status, typed.data.totalAmount, await stock()], [201, 1500, had - 2]);
assert.equal((await call("/api/orders/manual", { cookie: admin, body: { ...sale, items: [{ productId: product._id, quantity: 9999 }] } })).status, 409);

// custom printing settings: public to read, admin to change
const custom = (await call("/api/settings", { method: "GET" })).data;
assert.equal(custom.mug.price, 250);
assert.equal((await call("/api/settings", { method: "PUT", body: custom })).status, 401);
assert.equal((await call("/api/settings", { method: "PUT", cookie: admin, body: { ...custom, mug: { ...custom.mug, price: -1 } } })).status, 400);
assert.equal((await call("/api/settings", { method: "PUT", cookie: admin, body: { ...custom, mug: { ...custom.mug, price: 300, info: "11 oz ceramic" } } })).status, 200);
assert.equal((await call("/api/settings", { method: "GET" })).data.mug.info, "11 oz ceramic");
assert.equal((await call("/api/settings", { method: "GET" })).data.mug.price, 300);

// admin can save banners on a built site, and the shop sees the change
assert.equal((await call("/api/banner", { method: "PUT", cookie: admin, body: { intervalMs: 5000, slides: [{ imageUrl: "/shop/mugs.jpg", badgeText: "NEW YEAR", title: "Photo mugs", titleHighlight: "", subtitle: "Order by 28 December", buttonText: "Order now", buttonLink: "/design?type=mug" }] } })).status, 200);
assert.equal((await call("/api/banner", { method: "GET" })).data.slides[0].title, "Photo mugs");

// reviews: signed in, delivered, once each, hidden until approved
const review = (cookie) => call("/api/reviews", { cookie, body: { productId: product._id, name: "Ram", rating: 5, text: "Good" } });
const listed = async () => (await call(`/api/reviews?product=${product._id}`, { method: "GET" })).data;
assert.equal((await review()).status, 401);
assert.equal((await review(first)).status, 403, "not delivered yet");
// one email for each step, and none for a second click
sent.length = 0;
for (const step of [{ paid: true }, { paid: true }, { status: "processing" }, { status: "shipped" }, { status: "shipped" }]) await patch(both[0]._id, step);
assert.deepEqual(subjects(), ["We are making your order", "We received your payment", "Your order is on the way"]);
await patch(both[0]._id, { status: "completed" });
assert.deepEqual(subjects(), ["Your order was delivered"]);
assert.equal((await review(first)).status, 201);
assert.equal((await review(first)).status, 409);
assert.deepEqual(await listed(), []);
assert.equal((await call("/api/admin/reviews", { method: "GET" })).status, 401);
const waiting = (await call("/api/admin/reviews", { method: "GET", cookie: admin })).data[0];
await call("/api/admin/reviews", { method: "PATCH", cookie: admin, body: { id: waiting._id, approved: true } });
const shown = await listed();
assert.deepEqual([shown.length, shown[0].email], [1, undefined], "approved, without the email");

// accounts: only a confirmed email can set a password, and then sign in with it
const account = { firstName: "Sita", lastName: "Rai", password: "long-password" };
assert.equal((await call("/api/account", { body: account })).status, 401, "unconfirmed email");
const sita = await signUp(`sita${run}@x.co`, ip(11));
assert.equal((await call("/api/account", { cookie: sita, body: { ...account, password: "short" } })).status, 400);
assert.equal((await call("/api/account", { cookie: sita, body: { newPassword: "long-password" } })).status, 404, "no account yet");
sent.length = 0;
assert.equal((await call("/api/account", { cookie: sita, body: account })).status, 200);
assert.equal((await call("/api/account", { cookie: sita, body: account })).status, 200);
assert.deepEqual(subjects(), ["Welcome to Kurama"], "welcomed once");
const login = (password) => call("/api/account/login", { ip: ip(11), body: { email: `sita${run}@x.co`, password } });
assert.equal((await login("not-it-at-all")).status, 401);
const signedIn = await login("long-password");
assert.equal(signedIn.status, 200);
assert.equal((await call("/api/my-orders", { method: "GET", cookie: signedIn.cookie })).status, 200);

assert.equal((await call("/api/account", { body: { newPassword: "another-password" } })).status, 401);
assert.equal((await call("/api/account", { cookie: sita, body: { newPassword: "short" } })).status, 400);
assert.equal((await call("/api/account", { cookie: sita, body: { newPassword: "another-password" } })).status, 200);
assert.equal((await login("long-password")).status, 401, "old password");
assert.equal((await login("another-password")).status, 200);

// offers: only after a yes, once each, and both ways of unsubscribing work
await mongoose.connect(process.env.MONGODB_URI);
const people = mongoose.connection.collection("customers");
const me = `sita${run}@x.co`;
const daysAgo = (n) => new Date(Date.now() - n * 86_400_000);
const job = async (auth = "Bearer check") => { sent.length = 0; return (await call("/api/cron/offers", { method: "GET", auth })).status; };
const wantsOffers = async () => (await mine(sita)).offers;
assert.equal(await job("Bearer wrong"), 401);
await people.updateOne({ email: me }, { $set: { createdAt: daysAgo(3) } });
assert.equal(await job(), 200);
assert.deepEqual(subjects(), [], "never asked for offers");
await call("/api/account", { cookie: sita, body: { bag: [product._id] } });
assert.equal((await people.findOne({ email: me })).bag.length, 0, "no bag kept without a yes");
assert.equal((await call("/api/account", { body: { offers: true } })).status, 401);
assert.equal((await call("/api/account", { cookie: sita, body: { offers: true } })).status, 200);
assert.deepEqual([await wantsOffers(), contacts.get(me).unsubscribed], [true, false]);
await job();
const offerMail = sent[0].replace(/\r\n[ \t]/g, "");
assert.deepEqual(subjects(), ["Your 10% is waiting"]);
await job();
assert.deepEqual(subjects(), [], "not twice");
await call("/api/account", { cookie: sita, body: { bag: [product._id, "nonsense"] } });
await people.updateOne({ email: me }, { $set: { bagAt: daysAgo(2), offersSent: [] } });
await job();
assert.deepEqual(subjects(), ["You left this in your bag"]);
const token = offerMail.match(/List-Unsubscribe:\s*<[^>]*\?t=([\w.-]+)>/)[1];
assert.equal((await call(`/api/unsubscribe?t=${token.slice(0, -1)}`)).status, 400, "forged link");
assert.equal((await call(`/api/unsubscribe?t=${token}`)).status, 200);
assert.deepEqual([await wantsOffers(), contacts.get(me).unsubscribed, (await people.findOne({ email: me })).bag], [false, true, undefined]);
await call("/api/account", { cookie: sita, body: { offers: true } });
contacts.get(me).unsubscribed = true; // unsubscribed from a Broadcast, inside Resend
await people.updateOne({ email: me }, { $set: { offersSent: [] } });
await job();
assert.deepEqual([subjects(), await wantsOffers()], [[], false]);
await mongoose.disconnect();

// customers page: admin only, with guests who ordered too
assert.equal((await call("/api/customers", { method: "GET" })).status, 401);
const everyone = (await call("/api/customers", { method: "GET", cookie: admin })).data;
assert.deepEqual([everyone.find((p) => p.email === me).account, everyone.find((p) => p.email === `plain${run}@x.co`).account], [true, false]);
assert.ok(!JSON.stringify(everyone).includes("passwordHash"));

// design your own: saved for admin with its size, priced by the server, no stock touched
const design = { type: "tee", name: "Hari", phone: "9800000123", color: "Black", side: "Back", size: "L", widthCm: 25, place: "upper left", turn: 15, quantity: 2, price: 1 };
assert.equal((await call("/api/orders/custom", { ip: ip(12), body: { ...design, size: "" } })).status, 400);
assert.equal((await call("/api/orders/custom", { ip: ip(12), body: design })).status, 201);
const designed = (await call("/api/orders", { method: "GET", cookie: admin })).data.find((o) => o.customerPhone === design.phone);
assert.match(designed.items[0].productName, /Black, size L, back print, about 25 cm wide, placed upper left, turned 15°/);
assert.equal(designed.totalAmount, 0);
assert.equal((await patch(designed._id, { status: "cancelled" })).status, 200);
assert.equal((await patch(designed._id, { status: "pending" })).status, 200);

// print anything: saved for admin with the words the customer typed
const print = { type: "other", item: "Sticker", text: "round, 5 cm", quantity: 500, name: "Maya", phone: "9800000456" };
assert.equal((await call("/api/orders/custom", { ip: ip(13), body: { ...print, text: "" } })).status, 400);
assert.equal((await call("/api/orders/custom", { ip: ip(13), body: { ...print, email: "a@x.co,b@x.co" } })).status, 400);
sent.length = 0;
assert.equal((await call("/api/orders/custom", { ip: ip(13), body: print })).status, 201);
assert.deepEqual(subjects(), ["New print request from Maya"], "no email given, so only the shop hears");
assert.equal((await call("/api/orders/custom", { ip: ip(13), body: { ...print, email: `maya${run}@x.co` } })).status, 201);
assert.deepEqual(subjects(), ["New print request from Maya", "We got your print request"]);

// a card admin adds: customers design on it, priced from the card
const hoodie = { id: "hoodie1", name: "Hoodie", image: "", price: 1500, maxCm: 30, info: "Fleece", enabled: true };
assert.equal((await call("/api/settings", { method: "PUT", cookie: admin, body: { ...custom, items: [{ ...hoodie, name: "" }] } })).status, 400);
assert.equal((await call("/api/settings", { method: "PUT", cookie: admin, body: { ...custom, items: [hoodie] } })).status, 200);
const wanted = { type: "card", cardId: "hoodie1", name: "Nima", phone: "9800000789", widthCm: 25, quantity: 2 };
assert.equal((await call("/api/orders/custom", { ip: ip(14), body: { ...wanted, cardId: "nope" } })).status, 409);
assert.equal((await call("/api/orders/custom", { ip: ip(14), body: wanted })).status, 201);
assert.equal((await call("/api/orders", { method: "GET", cookie: admin })).data.find((o) => o.customerPhone === wanted.phone).totalAmount, 3000);

// resend too soon
assert.equal((await call("/api/signup", { body: { email: `g${run}@x.co` }, ip: ip(8) })).status, 429);

smtp.close();
resend.close();
resend.closeAllConnections();
console.log("admin lock, signup bonus, stock, colours, my orders, WhatsApp sales, settings, reviews, emails and offers: all checks passed");
