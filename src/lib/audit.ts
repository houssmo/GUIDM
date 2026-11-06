import { getDb, newId, nowIso } from "@/lib/db";

export async function logAudit(params: {
  orgId: string;
  userId: string | null;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  detail?: string;
}): Promise<void> {
  try {
    const db = await getDb();
    await db.run(
      `INSERT INTO audit_log (id, org_id, user_id, actor_name, action, entity_type, entity_id, detail, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId(),
        params.orgId,
        params.userId,
        params.actorName,
        params.action,
        params.entityType,
        params.entityId,
        params.detail ?? "",
        nowIso(),
      ],
    );
  } catch {
    // Le journal ne doit jamais faire échouer l'action métier.
  }
}

export interface AuditEntry {
  id: string;
  actor_name: string;
  action: string;
  entity_type: string;
  entity_id: string;
  detail: string;
  created_at: string;
}

export async function listAudit(orgId: string, limit = 80): Promise<AuditEntry[]> {
  const db = await getDb();
  return db.all<AuditEntry>(
    `SELECT id, actor_name, action, entity_type, entity_id, detail, created_at
     FROM audit_log WHERE org_id = ? ORDER BY created_at DESC LIMIT ?`,
    [orgId, limit],
  );
}
