// Server only: customer passwords are stored as salted scrypt hashes, never as typed.
import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

export const MIN_PASSWORD = 8;

export function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function passwordMatches(password: string, stored: string) {
  const expected = Buffer.from(stored);
  const given = Buffer.from(hashPassword(password, stored.split(":")[0]));
  return given.length === expected.length && timingSafeEqual(given, expected);
}
