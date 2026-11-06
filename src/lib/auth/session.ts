import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, newId, nowIso } from "@/lib/db";
import { randomToken, sha256 } from "./password";

const COOKIE_NAME = "guidm_session";
const SESSION_DAYS = 30;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "member";
  orgId: string;
  orgName: string;
}

interface UserRow {
  id: string;
  org_id: string;
  email: string;
  name: string;
  role: string;
  org_name: string;
}

export async function createSession(userId: string): Promise<void> {
  const db = await getDb();
  const token = randomToken();
  const tokenHash = await sha256(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await db.run(
    "INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
    [newId(), userId, tokenHash, expires.toISOString(), nowIso()],
  );

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) {
    const db = await getDb();
    await db.run("DELETE FROM sessions WHERE token_hash = ?", [await sha256(token)]);
  }
  store.delete(COOKIE_NAME);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const db = await getDb();
  const tokenHash = await sha256(token);
  const row = await db.first<UserRow>(
    `SELECT u.id, u.org_id, u.email, u.name, u.role, o.name AS org_name
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     JOIN organizations o ON o.id = u.org_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
    [tokenHash, nowIso()],
  );

  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role === "admin" ? "admin" : "member",
    orgId: row.org_id,
    orgName: row.org_name,
  };
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/app/equipe?erreur=admin");
  return user;
}
