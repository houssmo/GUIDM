"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb, newId, nowIso } from "@/lib/db";
import { hashPassword, normalizeEmail, passwordIssues } from "@/lib/auth/password";
import { requireAdmin, requireUser } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function addMemberAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const name = text(formData, "name");
  const email = normalizeEmail(text(formData, "email"));
  const password = String(formData.get("password") ?? "");
  const role = text(formData, "role") === "admin" ? "admin" : "member";

  const fail = (message: string) => redirect(`/app/equipe?erreur=${encodeURIComponent(message)}`);
  if (name.length < 2) fail("Le nom est requis.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail("Adresse électronique invalide.");
  const issue = passwordIssues(password);
  if (issue) fail(issue);

  const db = await getDb();
  const existing = await db.first<{ id: string }>(`SELECT id FROM users WHERE email = ?`, [email]);
  if (existing) fail("Un compte existe déjà avec cette adresse.");

  const hash = await hashPassword(password);
  const id = newId();
  await db.run(
    `INSERT INTO users (id, org_id, email, password_hash, name, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, admin.orgId, email, hash, name, role, nowIso()],
  );

  await logAudit({
    orgId: admin.orgId,
    userId: admin.id,
    actorName: admin.name,
    action: "ajout d'un membre",
    entityType: "user",
    entityId: id,
    detail: `${name} — ${role}`,
  });

  revalidatePath("/app/equipe");
  redirect(`/app/equipe?ok=${encodeURIComponent("Membre ajouté. Communiquez-lui son mot de passe temporaire.")}`);
}

export async function updateMemberRoleAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const userId = text(formData, "userId");
  const role = text(formData, "role") === "admin" ? "admin" : "member";
  if (userId === admin.id) {
    redirect(`/app/equipe?erreur=${encodeURIComponent("Vous ne pouvez pas modifier votre propre rôle.")}`);
  }
  const db = await getDb();
  await db.run(`UPDATE users SET role = ? WHERE id = ? AND org_id = ?`, [role, userId, admin.orgId]);
  await logAudit({
    orgId: admin.orgId,
    userId: admin.id,
    actorName: admin.name,
    action: "changement de rôle",
    entityType: "user",
    entityId: userId,
    detail: role,
  });
  revalidatePath("/app/equipe");
  redirect(`/app/equipe?ok=${encodeURIComponent("Rôle mis à jour.")}`);
}

export async function removeMemberAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const userId = text(formData, "userId");
  if (userId === admin.id) {
    redirect(`/app/equipe?erreur=${encodeURIComponent("Vous ne pouvez pas supprimer votre propre compte.")}`);
  }
  const db = await getDb();
  await db.run(`DELETE FROM sessions WHERE user_id = ?`, [userId]);
  await db.run(`DELETE FROM users WHERE id = ? AND org_id = ?`, [userId, admin.orgId]);
  await logAudit({
    orgId: admin.orgId,
    userId: admin.id,
    actorName: admin.name,
    action: "retrait d'un membre",
    entityType: "user",
    entityId: userId,
  });
  revalidatePath("/app/equipe");
  redirect(`/app/equipe?ok=${encodeURIComponent("Membre retiré.")}`);
}

export async function renameOrgAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (user.role !== "admin") redirect(`/app/equipe?erreur=${encodeURIComponent("Réservé aux administrateurs.")}`);
  const name = text(formData, "name");
  if (name.length < 2) redirect(`/app/equipe?erreur=${encodeURIComponent("Le nom est requis.")}`);
  const db = await getDb();
  await db.run(`UPDATE organizations SET name = ? WHERE id = ?`, [name, user.orgId]);
  revalidatePath("/app/equipe");
  redirect(`/app/equipe?ok=${encodeURIComponent("Organisation renommée.")}`);
}
