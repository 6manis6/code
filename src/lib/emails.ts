// Every email the site sends, as { subject, text, html }. Tables and inline styles, because email apps ignore most CSS.
import { SITE_URL } from "./seo.ts";
import { PAYMENTS, WHATSAPP, money } from "./shop.ts";

type MailOrder = {
  _id: unknown;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  status: string;
  paid?: boolean;
  items: { productId?: unknown; productName: string; productImage?: string; quantity: number; price: number }[];
  discount?: number;
  totalAmount: number;
  payment?: string;
  note?: string;
  chowk?: string;
  wardNumber?: string;
  city?: string;
  district?: string;
};

type Parts = {
  subject: string;
  heading: string;
  lines: string[];
  code?: string;
  photo?: string;
  order?: MailOrder;
  steps?: boolean;
  buttons?: [label: string, path: string][];
  foot?: string;
};

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");

const link = (path: string) => new URL(path, SITE_URL).href;
const price = (amount: number) => (amount ? money(amount) : "Price on request");
const address = (o: MailOrder) => [o.chowk, o.wardNumber && `Ward ${o.wardNumber}`, o.city, o.district].filter(Boolean).join(", ");

// The first name, only if it is a plain word: these emails go to typed addresses, so a web address must not ride along.
const hello = (name = "") => {
  const first = name.trim().split(/\s+/)[0];
  return /^[\p{L}\p{M}'-]{1,30}$/u.test(first) ? `Hi ${first},` : "Hi,";
};

const STEPS = [["pending", "Received"], ["processing", "Making"], ["shipped", "On the way"], ["completed", "Delivered"]];
const QUESTIONS = "Questions? Reply to this email or message us on WhatsApp.";

function build({ subject, heading, lines, code, photo, order, steps, buttons = [], foot = QUESTIONS }: Parts) {
  const where = order && address(order);
  const text = [
    ...lines,
    order && [
      ...order.items.map((i) => `- ${i.productName} x ${i.quantity}: ${price(i.price * i.quantity)}`),
      order.discount ? `10% signup discount: -${money(order.discount)}` : "",
      `Total before delivery: ${price(order.totalAmount)}${order.paid ? " (paid)" : ""}`,
      where && `Deliver to: ${where}`,
      `Order ID: ${order._id}`,
    ].filter(Boolean).join("\n"),
    ...buttons.map(([label, path]) => `${label}: ${link(path)}`),
    foot,
    "Kurama Collections, Nepal",
  ].filter(Boolean).join("\n\n");

  const row = (left: string, right: string, style = "") =>
    `<tr><td colspan="2" style="padding:6px 0;${style}">${escapeHtml(left)}</td><td align="right" style="padding:6px 0;white-space:nowrap;${style}">${escapeHtml(right)}</td></tr>`;
  const at = STEPS.findIndex(([status]) => status === order?.status);
  const progress = steps && at >= 0
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0 8px"><tr>${STEPS.map(([, label], i) =>
        `<td width="25%" style="border-top:4px solid ${i <= at ? "#FF6B35" : "#e5e5e5"};padding-top:8px;font-size:12px;color:${i <= at ? "#171717" : "#737373"};font-weight:${i === at ? "bold" : "normal"}">${label}</td>`).join("")}</tr></table>`
    : "";
  const bag = order
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px;border-top:1px solid #e5e5e5;font-size:15px">${order.items.map((i) => {
        // a bad photo address must not stop the email, or the order that sends it
        const src = i.productImage && URL.canParse(i.productImage, SITE_URL) ? link(i.productImage) : "";
        return `<tr><td width="76" style="padding:12px 0">${/^https?:/.test(src) ? `<img src="${escapeHtml(src)}" alt="" width="64" height="64" style="display:block;object-fit:cover;background:#f5f5f5">` : ""}</td><td style="padding:12px 8px 12px 0">${escapeHtml(i.productName)}&nbsp;&times;&nbsp;${i.quantity}</td><td align="right" style="padding:12px 0;white-space:nowrap">${escapeHtml(price(i.price * i.quantity))}</td></tr>`;
      }).join("")}${order.discount ? row("10% signup discount", `-${money(order.discount)}`) : ""}${row(`Total before delivery${order.paid ? " (paid)" : ""}`, price(order.totalAmount), "border-top:1px solid #e5e5e5;font-weight:bold;padding-top:12px")}</table>
      <p style="margin:16px 0 0;font-size:14px;color:#525252">${where ? `Deliver to: ${escapeHtml(where)}<br>` : ""}Order ID: ${escapeHtml(String(order._id))}</p>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;background:#ffffff">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff"><tr><td align="center" style="padding:24px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#171717;text-align:left">
<tr><td style="border-bottom:1px solid #e5e5e5;padding-bottom:16px">
<a href="${link("/")}" style="color:#171717;text-decoration:none;font-weight:bold;font-size:18px;text-transform:uppercase"><img src="${link("/kc-small.png")}" alt="" width="40" height="40" style="border-radius:20px;vertical-align:middle;margin-right:10px">Kurama Collections</a>
</td></tr>
<tr><td style="padding:28px 0">
${photo ? `<img src="${link(photo)}" alt="" width="560" style="display:block;width:100%;height:auto;margin-bottom:28px">` : ""}
<h1 style="margin:0 0 16px;font-size:28px;line-height:1.2">${escapeHtml(heading)}</h1>
${lines.map((line) => `<p style="margin:0 0 12px;white-space:pre-line">${escapeHtml(line)}</p>`).join("\n")}
${code ? `<p style="margin:24px 0;padding:20px;background:#f5f5f5;border-left:4px solid #FF6B35;font-size:36px;font-weight:bold;letter-spacing:8px;text-align:center">${code}</p>` : ""}
${progress}${bag}
${buttons.map(([label, path], i) => `<a href="${escapeHtml(link(path))}" style="display:block;margin-top:${i ? 12 : 28}px;padding:15px 20px;border:1px solid #171717;background:${i ? "#ffffff" : "#171717"};color:${i ? "#171717" : "#ffffff"};font-weight:bold;text-align:center;text-decoration:none">${escapeHtml(label)}</a>`).join("\n")}
</td></tr>
<tr><td style="border-top:1px solid #e5e5e5;padding-top:16px;font-size:14px;color:#525252">
${escapeHtml(foot).replace("WhatsApp", `<a href="https://wa.me/${WHATSAPP}" style="color:#171717">WhatsApp</a>`)}<br>Kurama Collections, Nepal
</td></tr>
</table>
</td></tr></table>
</body>
</html>`;
  return { subject, text, html };
}

export type Mail = ReturnType<typeof build>;

export const codeEmail = (code: string) =>
  build({
    subject: `${code} is your Kurama code`,
    heading: "Your code",
    lines: [`Your code is ${code}. It works for 10 minutes.`],
    code,
    foot: "If you did not ask for this code, ignore this email.",
  });

export const welcomeEmail = (firstName: string, discount: boolean) =>
  build({
    subject: "Welcome to Kurama",
    heading: "Welcome to Kurama",
    photo: "/shop/hero.jpg",
    lines: [
      hello(firstName),
      "Your account is ready. You can now see your orders and review what you buy.",
      ...(discount ? ["Your first order gets 10% off. Stay signed in and order with this email, and it comes off at checkout."] : []),
      "Want your own design? Put your photo or text on a mug or T-shirt.",
    ],
    buttons: [["Start shopping", "/collections"], ["Design your own", "/design"]],
  });

export function receivedEmail(order: MailOrder) {
  const bank = PAYMENTS["Bank transfer"];
  return build({
    subject: "We got your order",
    heading: "We got your order",
    lines: [
      hello(order.customerName),
      "Thank you! We will message you on WhatsApp to confirm your order, the delivery charge and the date.",
      `Please do not send money before we confirm. ${bank ? `Then pay by bank transfer:\n${bank}` : "We will send the bank details on WhatsApp."}`,
    ],
    order,
    steps: true,
    buttons: [["See my order", "/account"]],
  });
}

// The words a visitor typed are left out: this goes to an address nobody has confirmed.
export const requestEmail = (name: string) =>
  build({
    subject: "We got your print request",
    heading: "We got your print request",
    lines: [
      hello(name),
      "We will reply on WhatsApp to confirm the design, price and delivery charge before you pay.",
      "If you have not sent us the WhatsApp message yet, please send it with your photo or logo.",
    ],
  });

const STATUS: Record<string, { title: string; lines: string[] }> = {
  paid: { title: "We received your payment", lines: ["Thank you, your payment has arrived."] },
  processing: { title: "We are making your order", lines: ["Your order is being made now. We will email you when it is on the way."] },
  shipped: { title: "Your order is on the way", lines: ["It has left our shop. Keep your phone on so the delivery person can reach you."] },
  completed: { title: "Your order was delivered", lines: ["Thank you for shopping with us!", "If anything is damaged or wrong, message us on WhatsApp with a photo."] },
  cancelled: { title: "Your order was cancelled", lines: ["If you did not expect this, or you have already paid, message us on WhatsApp."] },
};

// step: "paid" or the order's new status. Null when that step has no email.
export function stepEmail(order: MailOrder, step: string): Mail | null {
  const message = STATUS[step];
  if (!message) return null;
  const bought = step === "completed" && order.items.find((i) => i.productId);
  return build({
    subject: message.title,
    heading: message.title,
    lines: [hello(order.customerName), ...message.lines],
    order,
    steps: true,
    buttons: [bought ? ["Leave a review", `/products/${bought.productId}`] : ["See my order", "/account"]],
  });
}

// To the shop
export const newOrderEmail = (order: MailOrder, kind: "order" | "print request") =>
  build({
    subject: `New ${kind} from ${order.customerName}`,
    heading: `New ${kind}`,
    lines: [
      [order.customerName, order.customerPhone, order.customerEmail].filter(Boolean).join("\n"),
      ...(order.payment ? [`Payment: ${order.payment}`] : []),
      ...(order.note ? [order.note] : []),
    ],
    order,
    buttons: [["Open orders", "/admin/orders"]],
    foot: order.customerEmail ? "Reply to this email to write to the customer." : "No email given. Message the customer on their phone number.",
  });

export const contactEmail = (name: string, email: string, message: string) =>
  build({
    subject: `New message from ${name}`,
    heading: "New message",
    lines: [`${name}\n${email}`, message],
    foot: "Reply to this email to write to the customer.",
  });
