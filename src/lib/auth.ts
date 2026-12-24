// Admin session: an expiry time signed with the admin login, so changing the password signs everyone out.
// Web Crypto only, because middleware runs on the edge runtime.
export const SESSION_COOKIE = "admin_session";
export const SESSION_SECONDS = 60 * 60 * 24 * 7;

async function sign(data: string): Promise<string> {
  const { ADMIN_USERNAME, ADMIN_PASSWORD } = process.env;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(`${ADMIN_USERNAME}:${ADMIN_PASSWORD}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return Array.from(new Uint8Array(signature), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

// No fallback login: without both variables nobody can sign in.
export function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD);
}

export async function checkLogin(username: unknown, password: unknown) {
  if (!isAdminConfigured()) return false;
  const given = await sign(JSON.stringify([username, password]));
  const expected = await sign(
    JSON.stringify([process.env.ADMIN_USERNAME, process.env.ADMIN_PASSWORD]),
  );
  return given === expected;
}

export async function createSession(): Promise<string> {
  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  return `${expires}.${await sign(expires)}`;
}

export async function isValidSession(token: string | undefined) {
  if (!token || !isAdminConfigured()) return false;
  const [expires, signature] = token.split(".");
  if (!(Number(expires) > Date.now())) return false;
  return signature === (await sign(expires));
}
