// Server only: sends the emails in emails.ts through any SMTP service (Resend, Gmail).
import nodemailer from "nodemailer";
import type { Mail } from "./emails";

// Resend's login name is "resend", so the login is only an address when it looks like one.
function settings() {
  const { SMTP_USER: user, SMTP_PASS: pass, CONTACT_FROM_EMAIL, CONTACT_RECEIVER_EMAIL } = process.env;
  const login = user?.includes("@") ? user : undefined;
  return { user, pass, from: CONTACT_FROM_EMAIL || login, shop: CONTACT_RECEIVER_EMAIL || login };
}

export function mailReady() {
  const { user, pass, from } = settings();
  return Boolean(user && pass && from);
}

// Throws if it cannot be sent. Replies reach the shop unless replyTo says otherwise.
export async function sendMail(to: string, mail: Mail, replyTo?: string) {
  const { user, pass, from, shop } = settings();
  await nodemailer
    .createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: { user, pass },
      // the defaults are minutes long, and a customer may be waiting on this
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    })
    // offers may come from their own address, so spam complaints about them hurt codes and orders less
    .sendMail({ from: `Kurama Collections <${(mail.headers && process.env.OFFERS_FROM_EMAIL) || from}>`, to, replyTo: replyTo || shop, ...mail });
}

// Never throws: a failed email must not fail the order or the admin's update.
export async function notify(to: string | undefined, mail: Mail | null, replyTo?: string) {
  if (!to || !mail || !mailReady()) return;
  try {
    await sendMail(to, mail, replyTo);
  } catch (error) {
    console.error(`Email "${mail.subject}" failed:`, error);
  }
}

export async function notifyShop(mail: Mail, replyTo?: string) {
  const { shop } = settings();
  if (!shop) return console.error("Set CONTACT_RECEIVER_EMAIL to get shop emails");
  await notify(shop, mail, replyTo);
}
