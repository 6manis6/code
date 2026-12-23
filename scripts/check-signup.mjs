// End-to-end check of the signup bonus and admin lock. It writes data: use a throwaway database only.
// Start the site with:  MONGODB_URI=<throwaway> ADMIN_USERNAME=check ADMIN_PASSWORD=check-pass BONUS_SECRET=check
//   IP_HEADER=x-test-ip SMTP_HOST=127.0.0.1 SMTP_PORT=2599 SMTP_USER=a@b.co SMTP_PASS=x npm start
// then:  node scripts/check-signup.mjs   (another port: BASE=http://localhost:3100)
import assert from "node:assert/strict";
import net from "node:net";

const BASE = process.env.BASE || "http://localhost:3000";
let mail = "";
const smtp = net.createServer((socket) => {
  let data = false;
  socket.write("220 check\r\n");
  socket.on("data", (chunk) => {
    const text = chunk.toString();
    if (data) {
      mail += text;
      if (mail.endsWith("\r\n.\r\n")) { data = false; socket.write("250 ok\r\n"); }
    } else if (/^EHLO/i.test(text)) socket.write("250-check\r\n250 AUTH PLAIN LOGIN\r\n");
    else if (/^AUTH/i.test(text)) socket.write("235 ok\r\n");
    else if (/^DATA/i.test(text)) { data = true; socket.write("354 go\r\n"); }
    else if (/^QUIT/i.test(text)) socket.end("221 bye\r\n");
    else socket.write("250 ok\r\n");
  });
});
await new Promise((done) => smtp.listen(2599, done));

async function call(path, { method = "POST", body, ip, cookie } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { "content-type": "application/json", ...(ip && { "x-test-ip": ip }), ...(cookie && { cookie }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, cookie: res.headers.get("set-cookie")?.split(";")[0], ...(await res.json()) };
}

async function signUp(email, ip) {
  mail = "";
  assert.equal((await call("/api/signup", { body: { email }, ip })).status, 200, `code for ${email}`);
  const code = mail.match(/Your code is (\d{6})/)[1];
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
// same IP, new email and phone
o = await order(`c${run}@x.co`, phone(3), ip(2), await signUp(`c${run}@x.co`, ip(2)));
assert.equal(o.discount, 0, "repeat IP");
// an email that ordered before signing up
o = await order(`plain${run}@x.co`, phone(4), ip(4), await signUp(`plain${run}@x.co`, ip(4)));
assert.equal(o.discount, 0, "not a first order");
// signed up as one email, ordering as another; a forged cookie; no IP
const d = await signUp(`d${run}@x.co`, ip(5));
assert.equal((await order(`e${run}@x.co`, phone(5), ip(5), d)).discount, 0, "other email");
assert.equal((await order(`f${run}@x.co`, phone(6), ip(6), d.slice(0, -1) + "z")).discount, 0, "forged cookie");
assert.equal((await order(`d${run}@x.co`, phone(7), undefined, d)).discount, 0, "no IP");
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

// colours: saved with the product, required when ordering, written on the order with its photo
const tee = (await call("/api/products", { cookie: admin, body: { name: "Check tee", description: "x", price: 500, originalPrice: 600, image: "/kc.png", category: "clothing", stock: 5, images: ["/a.jpg"], colors: [{ name: "Red", images: ["/red.jpg"] }] } })).data;
const colored = (color) => call("/api/orders", { ip: ip(10), body: { customerName: "Check", customerEmail: `i${run}@x.co`, customerPhone: phone(9), district: "Jhapa", city: "Birtamod", wardNumber: "1", chowk: "x", payment: "Bank transfer", items: [{ productId: tee._id, size: "M", color, quantity: 1 }] } });
assert.equal((await colored(undefined)).status, 400, "colour required");
assert.equal((await colored("Blue")).status, 400, "unknown colour");
const red = (await colored("Red")).data.items[0];
assert.deepEqual([red.productName, red.productImage], ["Check tee (Red, M)", "/red.jpg"]);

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
assert.equal((await call("/api/settings", { method: "PUT", cookie: admin, body: { ...custom, mug: { ...custom.mug, price: 300 } } })).status, 200);
assert.equal((await call("/api/settings", { method: "GET" })).data.mug.price, 300);

// admin can save banners on a built site, and the shop sees the change
assert.equal((await call("/api/banner", { method: "PUT", cookie: admin, body: { intervalMs: 5000, slides: [{ imageUrl: "/shop/mugs.jpg", badgeText: "NEW YEAR", title: "Photo mugs", titleHighlight: "", subtitle: "Order by 28 December", buttonText: "Order now", buttonLink: "/design?type=mug" }] } })).status, 200);
assert.equal((await call("/api/banner", { method: "GET" })).data.slides[0].title, "Photo mugs");

// reviews: signed in, delivered, once each, hidden until approved
const review = (cookie) => call("/api/reviews", { cookie, body: { productId: product._id, name: "Ram", rating: 5, text: "Good" } });
const listed = async () => (await call(`/api/reviews?product=${product._id}`, { method: "GET" })).data;
assert.equal((await review()).status, 401);
assert.equal((await review(first)).status, 403, "not delivered yet");
mail = "";
await patch(both[0]._id, { status: "completed" });
assert.match(mail, /marked as delivered/);
assert.equal((await review(first)).status, 201);
assert.equal((await review(first)).status, 409);
assert.deepEqual(await listed(), []);
assert.equal((await call("/api/admin/reviews", { method: "GET" })).status, 401);
const waiting = (await call("/api/admin/reviews", { method: "GET", cookie: admin })).data[0];
await call("/api/admin/reviews", { method: "PATCH", cookie: admin, body: { id: waiting._id, approved: true } });
const shown = await listed();
assert.deepEqual([shown.length, shown[0].email], [1, undefined], "approved, without the email");

// resend too soon
assert.equal((await call("/api/signup", { body: { email: `g${run}@x.co` }, ip: ip(8) })).status, 429);

smtp.close();
console.log("admin lock, signup bonus, stock, colours, my orders, WhatsApp sales, settings, reviews and status email: all checks passed");
