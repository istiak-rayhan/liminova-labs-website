import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { normalizeRole } from "@/lib/access";
import { getCmsStore } from "@/lib/cms-store";
import type { TeamRole } from "@/lib/cms-types";
import { ADMIN_COOKIE } from "@/lib/session-cookie";

const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export type DashboardSession = {
  email: string;
  role: TeamRole;
  memberId?: string;
};

function getSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET is not configured");
  }
  return new TextEncoder().encode(secret);
}

export function getAdminCredentials() {
  return {
    email: process.env.ADMIN_EMAIL ?? "",
    password: process.env.ADMIN_PASSWORD ?? "",
  };
}

export async function createAdminSession(
  email: string,
  role: TeamRole = "leadership",
  memberId?: string,
) {
  const token = await new SignJWT({ email, role, memberId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(getSecret());

  const jar = await cookies();
  jar.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearAdminSession() {
  const jar = await cookies();
  jar.delete(ADMIN_COOKIE);
}

/**
 * The signed-in person. For team members the saved record decides, not the
 * cookie: a switched-off account, a changed role or a new password takes
 * effect within seconds instead of when the cookie expires.
 */
export async function getAdminSession(): Promise<DashboardSession | null> {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  if (!token) return null;

  let payload;
  try {
    ({ payload } = await jwtVerify(token, getSecret()));
  } catch {
    return null;
  }
  const role = normalizeRole(payload.role);
  if (!role || typeof payload.email !== "string") return null;
  if (typeof payload.memberId !== "string") return { email: payload.email, role };

  const store = await getCmsStore();
  const member = store.team.find((item) => item.id === payload.memberId);
  if (!member?.active || !member.email) return null;
  // Cookie times are whole seconds, so allow one second of rounding.
  const issuedAt = ((payload.iat ?? 0) + 1) * 1000;
  if (member.sessionsFrom && issuedAt < Date.parse(member.sessionsFrom)) return null;
  return { email: member.email, role: member.role, memberId: member.id };
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [scheme, salt, hex] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hex) return false;
  const actual = scryptSync(password, salt, 32);
  const expected = Buffer.from(hex, "hex");
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function verifyCredentials(email: string, password: string) {
  const expected = getAdminCredentials();
  if (!expected.email || !expected.password) return false;
  return (
    timingSafeEqualString(email.trim().toLowerCase(), expected.email.toLowerCase()) &&
    timingSafeEqualString(password, expected.password)
  );
}

function timingSafeEqualString(a: string, b: string) {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) {
    const pad = Buffer.alloc(aBuf.length);
    timingSafeEqual(aBuf, pad);
    return false;
  }
  return timingSafeEqual(aBuf, bBuf);
}
