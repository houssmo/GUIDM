"use server";

import { redirect } from "next/navigation";
import { getDb, newId, nowIso } from "@/lib/db";
import { hashPassword, normalizeEmail, passwordIssues, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import { ensureSeed } from "@/lib/bootstrap";

interface UserRow {
  id: string;
  org_id: string;
  name: string;
  email: string;
  role: string;
  password_hash: string;
}

export async function loginAction(formData: FormData): Promise<void> {
  await ensureSeed();
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");

  const db = await getDb();
  const user = await db.first<UserRow>(
    `SELECT id, org_id, name, email, role, password_hash FROM users WHERE email = ?`,
    [email],
  );

  if (!user || !(await verifyPassword(password, user.password_hash))) {
    redirect(`/login?erreur=${encodeURIComponent("Identifiants incorrects.")}`);
  }

  await createSession(user.id);
  await db.run(`UPDATE users SET last_login_at = ? WHERE id = ?`, [nowIso(), user.id]);
  await logAudit({
    orgId: user.org_id,
    userId: user.id,
    actorName: user.name,
    action: "connexion",
    entityType: "session",
    entityId: user.id,
    detail: "Ouverture de session",
  });

  redirect("/app");
}

export async function registerAction(formData: FormData): Promise<void> {
  await ensureSeed();
  const orgName = String(formData.get("organisation") ?? "").trim();
  const name = String(formData.get("nom") ?? "").trim();
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const fail = (message: string) =>
    redirect(`/register?erreur=${encodeURIComponent(message)}&organisation=${encodeURIComponent(orgName)}&nom=${encodeURIComponent(name)}&email=${encodeURIComponent(email)}`);

  if (orgName.length < 2) fail("Le nom de l'organisation est requis.");
  if (name.length < 2) fail("Votre nom est requis.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail("Adresse électronique invalide.");
  const issue = passwordIssues(password);
  if (issue) fail(issue);
  if (password !== confirm) fail("Les deux mots de passe ne correspondent pas.");

  const db = await getDb();
  const existing = await db.first<{ id: string }>(`SELECT id FROM users WHERE email = ?`, [email]);
  if (existing) fail("Un compte existe déjà avec cette adresse.");

  const orgId = newId();
  const userId = newId();
  const now = nowIso();
  const passwordHash = await hashPassword(password);

  await db.batch([
    { sql: `INSERT INTO organizations (id, name, created_at) VALUES (?, ?, ?)`, params: [orgId, orgName, now] },
    {
      sql: `INSERT INTO users (id, org_id, email, password_hash, name, role, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, 'admin', ?, ?)`,
      params: [userId, orgId, email, passwordHash, name, now, now],
    },
  ]);

  await createSession(userId);
  await logAudit({
    orgId,
    userId,
    actorName: name,
    action: "création d'organisation",
    entityType: "organization",
    entityId: orgId,
    detail: orgName,
  });

  redirect("/app");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}
