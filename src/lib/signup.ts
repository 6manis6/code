// Server only: the rules behind the 10% signup bonus.
import { createHmac, timingSafeEqual } from "crypto";
import { isIP } from "net";

export const SIGNUP_COOKIE = "kc_signup";
export const SIGNUP_DAYS = 30;
export const BONUS_RATE = 0.1;

// No secret means no bonus: nothing can be signed or hashed.
export const bonusEnabled = () => Boolean(process.env.BONUS_SECRET);

export function hash(value: string) {
  return createHmac("sha256", process.env.BONUS_SECRET!).update(value).digest("hex");
}

export function emailKey(email: unknown): string | null {
  const match = String(email ?? "").trim().toLowerCase().match(/^([^\s@,;:<>()"]+)@([^\s@,;:<>()"]+\.[^\s@,;:<>()"]+)$/);
  if (!match) return null;
  let [, local, domain] = match;
  local = local.split("+")[0];
  if (domain === "gmail.com" || domain === "googlemail.com") {
    local = local.replace(/\./g, "");
    domain = "gmail.com";
  }
  return local ? `${local}@${domain}` : null;
}

// Nepal mobile numbers only, as 10 digits.
export function phoneKey(phone: unknown): string | null {
  const digits = String(phone ?? "").replace(/\D/g, "").replace(/^(00)?977(?=9\d{9}$)/, "").replace(/^0(?=9\d{9}$)/, "");
  return /^9[678]\d{8}$/.test(digits) ? digits : null;
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Orders store what the customer typed, so match every way of writing the same email.
// shortcut: "+tag" is ignored for every domain; limit it to known providers if one ever gives "a+x" its own mailbox.
export function emailFilter(email: string) {
  const [local, domain] = email.split("@");
  const gmail = domain === "gmail.com";
  const name = gmail ? local.split("").map(escapeRegex).join("\\.*") : escapeRegex(local);
  const host = gmail ? "(gmail|googlemail)\\.com" : escapeRegex(domain);
  return { $regex: `^\\s*${name}(\\+[^@]*)?@${host}\\s*$`, $options: "i" };
}

export function earlierOrderFilter(email: string, phone: string) {
  return {
    $or: [
      { customerEmail: emailFilter(email) },
      { customerPhone: { $regex: `${phone.split("").join("\\D*")}\\D*$` } },
    ],
  };
}

// Only the header the host itself sets is trusted. Elsewhere than Vercel, name it in IP_HEADER.
export function clientIp(headers: Headers): string | null {
  const header = process.env.IP_HEADER || (process.env.VERCEL ? "x-real-ip" : "");
  // a local dev server has no proxy to set the header
  if (!header) return process.env.NODE_ENV === "development" ? "127.0.0.1" : null;
  // in a list, the last entry is the one the host's own proxy added
  const ip = (headers.get(header)?.split(",").pop() ?? "").trim().replace(/^::ffff:(?=\d+\.)/i, "");
  const version = isIP(ip);
  if (version === 4) return ip;
  if (version !== 6) return null;
  // one home gets a whole /64, so count the /64 and not the single address
  const [head, tail] = ip.toLowerCase().split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups = tail === undefined ? left : [...left, ...Array(8 - left.length - right.length).fill("0"), ...right];
  return groups.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(":") + "::/64";
}

export function signupToken(email: string) {
  const data = `${Buffer.from(email).toString("base64url")}.${Date.now() + SIGNUP_DAYS * 86400_000}`;
  return `${data}.${hash(`cookie:${data}`)}`;
}

const sameText = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

// For the unsubscribe link: never expires, and only works for turning offers off.
export const unsubscribeToken = (email: string) => `${Buffer.from(email).toString("base64url")}.${hash(`unsubscribe:${email}`)}`;

export function unsubscribedEmail(token: string | null): string | null {
  if (!token || !bonusEnabled()) return null;
  const email = Buffer.from(token.split(".")[0], "base64url").toString();
  return sameText(Buffer.from(token).toString("hex"), Buffer.from(unsubscribeToken(email)).toString("hex")) ? email : null;
}

// The verified email key inside the cookie, or null if missing, forged or expired.
export function signedUpEmail(token: string | undefined): string | null {
  if (!token || !bonusEnabled()) return null;
  const [email, expires, signature = ""] = token.split(".");
  const expected = Buffer.from(hash(`cookie:${email}.${expires}`));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return Number(expires) > Date.now() ? Buffer.from(email, "base64url").toString() : null;
}
