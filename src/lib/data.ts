import { getDb, newId, nowIso } from "@/lib/db";
import type { AnalysisResult } from "@/lib/analysis/types";
import type { ManualAssessmentDraft } from "@/lib/manual-evaluation";
import type { AssessmentInput, AssessmentResult, ModuleAnswers, ModuleInput, ProductInput } from "@/lib/engine";

export interface ProductRecord {
  id: string;
  org_id: string;
  name: string;
  manufacturer: string;
  version: string;
  description: string;
  intended_purpose: string;
  is_ivd: number;
  measuring_function: number;
  sterile: number;
  claims_consistency: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ModuleRecord {
  id: string;
  product_id: string;
  name: string;
  description: string;
  position: number;
  created_at: string;
}

export interface ClaimRecord {
  id: string;
  product_id: string;
  source_type: string;
  source_ref: string;
  text: string;
  medical_claim: number;
  created_at: string;
}

export interface AssessmentRecord {
  id: string;
  org_id: string;
  product_id: string;
  reference: string;
  status: "draft" | "finalized";
  answers: string;
  snapshot: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
  finalized_at: string | null;
}

export interface AssessmentSummary extends AssessmentRecord {
  product_name: string;
  product_version: string;
  device_class: string | null;
  verdict: string | null;
}

export interface ProductListItem extends ProductRecord {
  module_count: number;
  assessment_count: number;
  device_class: string | null;
  last_verdict: string | null;
}

export interface ProductDetail extends ProductRecord {
  modules: ModuleRecord[];
  claims: ClaimRecord[];
  assessments: AssessmentSummary[];
}

export interface AnalysisRun {
  id: string;
  org_id: string;
  assessment_id: string;
  product_id: string;
  mode: "ai" | "fallback";
  provider: "anthropic" | "openai" | "fallback";
  model: string;
  confidence: "high" | "medium" | "low";
  source_text: string;
  questions: string[];
  notes: string[];
  warning: string;
  created_at: string;
}

interface AnalysisRow extends Omit<AnalysisRun, "questions" | "notes"> {
  questions: string;
  notes: string;
}

export interface AssessmentDetail {
  assessment: AssessmentRecord;
  product: ProductRecord;
  modules: ModuleRecord[];
  claims: ClaimRecord[];
  answers: Record<string, ModuleAnswers>;
  analysis: AnalysisRun | null;
}

export function defaultAnswers(): ModuleAnswers {
  return {
    role: "independent",
    purpose: "none",
    purposeStatement: "",
    dataAction: "storage",
    significance: "none",
    harm: "none",
    monitors: false,
    vital: false,
    immediateDanger: false,
    drivenDeviceClass: "unknown",
    closedLoop: false,
    contraception: false,
    necessaryForMedical: false,
    interfaces: "",
    aiUsed: false,
  };
}

export function defaultModuleAnswers(questions?: Partial<ModuleAnswers>): ModuleAnswers {
  return { ...defaultAnswers(), ...questions };
}

export function parseStringArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function parseAnswers(raw: string): Record<string, ModuleAnswers> {
  try {
    const parsed = JSON.parse(raw) as Record<string, Partial<ModuleAnswers>>;
    const result: Record<string, ModuleAnswers> = {};
    for (const [key, value] of Object.entries(parsed)) {
      result[key] = defaultModuleAnswers(value);
    }
    return result;
  } catch {
    return {};
  }
}

export function parseSnapshot(
  snapshot: string | null,
): { input: AssessmentInput; result: AssessmentResult; generatedAt: string } | null {
  if (!snapshot) return null;
  try {
    return JSON.parse(snapshot) as { input: AssessmentInput; result: AssessmentResult; generatedAt: string };
  } catch {
    return null;
  }
}

export function buildInput(
  product: ProductRecord,
  modules: ModuleRecord[],
  claims: ClaimRecord[],
  answers: Record<string, ModuleAnswers>,
): AssessmentInput {
  const productInput: ProductInput = {
    name: product.name,
    manufacturer: product.manufacturer,
    version: product.version,
    description: product.description,
    intendedPurpose: product.intended_purpose,
    isIvd: product.is_ivd === 1,
    measuringFunction: product.measuring_function === 1,
    sterile: product.sterile === 1,
    claimsConsistency: (["consistent", "partial", "inconsistent", "unknown"] as const).includes(
      product.claims_consistency as "consistent",
    )
      ? (product.claims_consistency as ProductInput["claimsConsistency"])
      : "unknown",
    claims: claims.map((claim) => ({
      id: claim.id,
      sourceType: (["notice", "website", "app_store", "brochure", "other"] as const).includes(
        claim.source_type as "notice",
      )
        ? (claim.source_type as "notice")
        : "other",
      sourceRef: claim.source_ref,
      text: claim.text,
      medicalClaim: claim.medical_claim === 1,
    })),
  };

  const moduleInputs: ModuleInput[] = modules.map((module) => {
    const stored = answers[module.id];
    return {
      id: module.id,
      name: module.name,
      description: module.description,
      answers: stored
        ? { ...stored, answered: true }
        : { ...defaultAnswers(), answered: false },
    };
  });

  return { product: productInput, modules: moduleInputs };
}

const PRODUCT_COLUMNS =
  "id, org_id, name, manufacturer, version, description, intended_purpose, is_ivd, measuring_function, sterile, claims_consistency, created_by, created_at, updated_at";

export async function listProducts(orgId: string): Promise<ProductListItem[]> {
  const db = await getDb();
  const products = await db.all<ProductRecord>(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE org_id = ? ORDER BY updated_at DESC`,
    [orgId],
  );
  const moduleCounts = await db.all<{ product_id: string; n: number }>(
    `SELECT product_id, COUNT(*) AS n FROM modules GROUP BY product_id`,
  );
  const assessments = await db.all<AssessmentRecord>(
    `SELECT id, org_id, product_id, reference, status, answers, snapshot, created_by, updated_by, created_at, updated_at, finalized_at
     FROM assessments WHERE org_id = ? ORDER BY created_at DESC`,
    [orgId],
  );

  return products.map((product) => {
    const related = assessments.filter((a) => a.product_id === product.id);
    const latest = related[0];
    const snapshot = latest ? parseSnapshot(latest.snapshot) : null;
    return {
      ...product,
      module_count: moduleCounts.find((m) => m.product_id === product.id)?.n ?? 0,
      assessment_count: related.length,
      device_class: snapshot?.result.classification.deviceClass ?? null,
      last_verdict: snapshot?.result.verdict ?? null,
    };
  });
}

export async function getProduct(orgId: string, id: string): Promise<ProductDetail | null> {
  const db = await getDb();
  const product = await db.first<ProductRecord>(
    `SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ? AND org_id = ?`,
    [id, orgId],
  );
  if (!product) return null;

  const modules = await db.all<ModuleRecord>(
    `SELECT id, product_id, name, description, position, created_at
     FROM modules WHERE product_id = ? ORDER BY position, created_at`,
    [id],
  );
  const claims = await db.all<ClaimRecord>(
    `SELECT id, product_id, source_type, source_ref, text, medical_claim, created_at
     FROM claims WHERE product_id = ? ORDER BY created_at`,
    [id],
  );
  const assessments = await listAssessments(orgId, id);

  return { ...product, modules, claims, assessments };
}

export async function createProduct(params: {
  orgId: string;
  userId: string;
  name: string;
  manufacturer: string;
  version: string;
  description: string;
  intendedPurpose: string;
  isIvd: boolean;
  measuringFunction: boolean;
  sterile: boolean;
  claimsConsistency: string;
}): Promise<string> {
  const db = await getDb();
  const id = newId();
  const now = nowIso();
  await db.run(
    `INSERT INTO products (id, org_id, name, manufacturer, version, description, intended_purpose, is_ivd, measuring_function, sterile, claims_consistency, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      params.orgId,
      params.name,
      params.manufacturer,
      params.version,
      params.description,
      params.intendedPurpose,
      params.isIvd ? 1 : 0,
      params.measuringFunction ? 1 : 0,
      params.sterile ? 1 : 0,
      params.claimsConsistency,
      params.userId,
      now,
      now,
    ],
  );
  return id;
}

export async function updateProduct(
  orgId: string,
  productId: string,
  data: {
    name: string;
    manufacturer: string;
    version: string;
    description: string;
    intendedPurpose: string;
    isIvd: boolean;
    measuringFunction: boolean;
    sterile: boolean;
    claimsConsistency: string;
  },
): Promise<void> {
  const db = await getDb();
  await db.run(
    `UPDATE products SET name = ?, manufacturer = ?, version = ?, description = ?, intended_purpose = ?, is_ivd = ?, measuring_function = ?, sterile = ?, claims_consistency = ?, updated_at = ?
     WHERE id = ? AND org_id = ?`,
    [
      data.name,
      data.manufacturer,
      data.version,
      data.description,
      data.intendedPurpose,
      data.isIvd ? 1 : 0,
      data.measuringFunction ? 1 : 0,
      data.sterile ? 1 : 0,
      data.claimsConsistency,
      nowIso(),
      productId,
      orgId,
    ],
  );
}

export async function deleteProduct(orgId: string, productId: string): Promise<void> {
  const db = await getDb();
  const owned = await db.first<{ id: string }>(`SELECT id FROM products WHERE id = ? AND org_id = ?`, [
    productId,
    orgId,
  ]);
  if (!owned) return;
  await db.batch([
    { sql: "DELETE FROM analysis_runs WHERE product_id = ?", params: [productId] },
    { sql: "DELETE FROM modules WHERE product_id = ?", params: [productId] },
    { sql: "DELETE FROM claims WHERE product_id = ?", params: [productId] },
    { sql: "DELETE FROM assessments WHERE product_id = ?", params: [productId] },
    { sql: "DELETE FROM products WHERE id = ?", params: [productId] },
  ]);
}

export async function addModule(productId: string, name: string, description: string): Promise<string> {
  const db = await getDb();
  const id = newId();
  const count = await db.first<{ n: number }>(`SELECT COUNT(*) AS n FROM modules WHERE product_id = ?`, [
    productId,
  ]);
  await db.run(
    `INSERT INTO modules (id, product_id, name, description, position, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [id, productId, name, description, count?.n ?? 0, nowIso()],
  );
  await db.run(`UPDATE products SET updated_at = ? WHERE id = ?`, [nowIso(), productId]);
  return id;
}

export async function updateModule(
  orgId: string,
  moduleId: string,
  name: string,
  description: string,
): Promise<void> {
  const db = await getDb();
  const owned = await db.first<{ id: string }>(
    `SELECT m.id FROM modules m JOIN products p ON p.id = m.product_id WHERE m.id = ? AND p.org_id = ?`,
    [moduleId, orgId],
  );
  if (!owned) return;
  await db.run(`UPDATE modules SET name = ?, description = ? WHERE id = ?`, [name, description, moduleId]);
}

export async function deleteModule(orgId: string, moduleId: string): Promise<void> {
  const db = await getDb();
  const owned = await db.first<{ product_id: string }>(
    `SELECT m.product_id FROM modules m JOIN products p ON p.id = m.product_id WHERE m.id = ? AND p.org_id = ?`,
    [moduleId, orgId],
  );
  if (!owned) return;
  await db.run(`DELETE FROM modules WHERE id = ?`, [moduleId]);
  await db.run(`UPDATE products SET updated_at = ? WHERE id = ?`, [nowIso(), owned.product_id]);
}

export async function addClaim(params: {
  productId: string;
  sourceType: string;
  sourceRef: string;
  text: string;
  medicalClaim: boolean;
}): Promise<void> {
  const db = await getDb();
  await db.run(
    `INSERT INTO claims (id, product_id, source_type, source_ref, text, medical_claim, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [newId(), params.productId, params.sourceType, params.sourceRef, params.text, params.medicalClaim ? 1 : 0, nowIso()],
  );
  await db.run(`UPDATE products SET updated_at = ? WHERE id = ?`, [nowIso(), params.productId]);
}

export async function updateClaim(
  orgId: string,
  claimId: string,
  medicalClaim: boolean,
): Promise<void> {
  const db = await getDb();
  const owned = await db.first<{ product_id: string }>(
    `SELECT c.product_id FROM claims c JOIN products p ON p.id = c.product_id WHERE c.id = ? AND p.org_id = ?`,
    [claimId, orgId],
  );
  if (!owned) return;
  await db.run(`UPDATE claims SET medical_claim = ? WHERE id = ?`, [medicalClaim ? 1 : 0, claimId]);
  await db.run(`UPDATE products SET updated_at = ? WHERE id = ?`, [nowIso(), owned.product_id]);
}

export async function deleteClaim(orgId: string, claimId: string): Promise<void> {
  const db = await getDb();
  const owned = await db.first<{ id: string }>(
    `SELECT c.id FROM claims c JOIN products p ON p.id = c.product_id WHERE c.id = ? AND p.org_id = ?`,
    [claimId, orgId],
  );
  if (!owned) return;
  await db.run(`DELETE FROM claims WHERE id = ?`, [claimId]);
}

async function nextAssessmentReference(orgId: string): Promise<string> {
  const db = await getDb();
  const year = new Date().getFullYear();
  let reference = "";
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const row = await db.first<{ n: number }>(
      `SELECT COUNT(*) AS n FROM assessments WHERE org_id = ? AND reference LIKE ?`,
      [orgId, `GUIDM-${year}-%`],
    );
    const candidate = `GUIDM-${year}-${String((row?.n ?? 0) + 1 + attempt).padStart(4, "0")}`;
    const exists = await db.first<{ id: string }>(`SELECT id FROM assessments WHERE reference = ?`, [candidate]);
    if (!exists) {
      reference = candidate;
      break;
    }
  }
  if (!reference) reference = `GUIDM-${year}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  return reference;
}

export async function createAssessment(orgId: string, productId: string, userId: string): Promise<string> {
  const db = await getDb();
  const reference = await nextAssessmentReference(orgId);
  const id = newId();
  const now = nowIso();
  await db.run(
    `INSERT INTO assessments (id, org_id, product_id, reference, status, answers, created_by, updated_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'draft', '{}', ?, ?, ?, ?)`,
    [id, orgId, productId, reference, userId, userId, now, now],
  );
  return id;
}

export async function createProductFromAnalysis(params: {
  orgId: string;
  userId: string;
  sourceText: string;
  result: AnalysisResult;
}): Promise<{ productId: string; assessmentId: string; reference: string }> {
  const db = await getDb();
  const { orgId, userId, sourceText, result } = params;
  if (result.modules.length === 0) {
    throw new Error("Aucun module n'a été identifié dans la fiche.");
  }

  const productId = newId();
  const assessmentId = newId();
  const analysisId = newId();
  const now = nowIso();
  const reference = await nextAssessmentReference(orgId);
  const claims = result.product.claims.slice(0, 20).map((claim) => ({
    id: newId(),
    ...claim,
  }));
  const modules = result.modules.slice(0, 20).map((module, position) => ({
    id: newId(),
    position,
    ...module,
  }));
  const answers = Object.fromEntries(modules.map((module) => [module.id, module.answers]));

  const statements: Array<{ sql: string; params: Array<string | number | null> }> = [
    {
      sql: `INSERT INTO products (id, org_id, name, manufacturer, version, description, intended_purpose, is_ivd, measuring_function, sterile, claims_consistency, created_by, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      params: [
        productId,
        orgId,
        result.product.name,
        result.product.manufacturer,
        result.product.version,
        result.product.description,
        result.product.intendedPurpose,
        result.product.isIvd ? 1 : 0,
        result.product.measuringFunction ? 1 : 0,
        result.product.sterile ? 1 : 0,
        result.product.claimsConsistency,
        userId,
        now,
        now,
      ],
    },
    ...claims.map((claim) => ({
      sql: `INSERT INTO claims (id, product_id, source_type, source_ref, text, medical_claim, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      params: [claim.id, productId, claim.sourceType, claim.sourceRef, claim.text, claim.medicalClaim ? 1 : 0, now],
    })),
    ...modules.map((module) => ({
      sql: `INSERT INTO modules (id, product_id, name, description, position, created_at)
            VALUES (?, ?, ?, ?, ?, ?)`,
      params: [module.id, productId, module.name, module.description, module.position, now],
    })),
    {
      sql: `INSERT INTO assessments (id, org_id, product_id, reference, status, answers, created_by, updated_by, created_at, updated_at)
            VALUES (?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?)`,
      params: [assessmentId, orgId, productId, reference, JSON.stringify(answers), userId, userId, now, now],
    },
    {
      sql: `INSERT INTO analysis_runs (id, org_id, assessment_id, product_id, mode, provider, model, confidence, source_text, questions, notes, warning, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      params: [
        analysisId,
        orgId,
        assessmentId,
        productId,
        result.mode,
        result.provider,
        result.model,
        result.confidence,
        sourceText.slice(0, 30_000),
        JSON.stringify(result.questions),
        JSON.stringify(result.notes),
        result.warning ?? "",
        now,
      ],
    },
  ];

  await db.batch(statements);
  return { productId, assessmentId, reference };
}

export async function createProductFromManualAssessment(params: {
  orgId: string;
  userId: string;
  draft: ManualAssessmentDraft;
}): Promise<{ productId: string; assessmentId: string; reference: string }> {
  const db = await getDb();
  const { orgId, userId, draft } = params;
  if (!draft.product.name) {
    throw new Error("Le nom du produit est requis.");
  }

  const productId = newId();
  const assessmentId = newId();
  const moduleId = newId();
  const now = nowIso();
  const reference = await nextAssessmentReference(orgId);
  const claims = draft.product.claims.slice(0, 20).map((claim) => ({
    id: newId(),
    ...claim,
  }));
  const answers = { [moduleId]: draft.module.answers };

  await db.batch([
    {
      sql: `INSERT INTO products (id, org_id, name, manufacturer, version, description, intended_purpose, is_ivd, measuring_function, sterile, claims_consistency, created_by, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      params: [
        productId,
        orgId,
        draft.product.name,
        draft.product.manufacturer,
        draft.product.version,
        draft.product.description,
        draft.product.intendedPurpose,
        draft.product.isIvd ? 1 : 0,
        draft.product.measuringFunction ? 1 : 0,
        draft.product.sterile ? 1 : 0,
        draft.product.claimsConsistency,
        userId,
        now,
        now,
      ],
    },
    ...claims.map((claim) => ({
      sql: `INSERT INTO claims (id, product_id, source_type, source_ref, text, medical_claim, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      params: [claim.id, productId, claim.sourceType, claim.sourceRef, claim.text, claim.medicalClaim ? 1 : 0, now],
    })),
    {
      sql: `INSERT INTO modules (id, product_id, name, description, position, created_at)
            VALUES (?, ?, ?, ?, ?, ?)`,
      params: [moduleId, productId, draft.module.name, draft.module.description, 0, now],
    },
    {
      sql: `INSERT INTO assessments (id, org_id, product_id, reference, status, answers, created_by, updated_by, created_at, updated_at)
            VALUES (?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?)`,
      params: [assessmentId, orgId, productId, reference, JSON.stringify(answers), userId, userId, now, now],
    },
  ]);

  return { productId, assessmentId, reference };
}

export async function listAssessments(orgId: string, productId?: string): Promise<AssessmentSummary[]> {
  const db = await getDb();
  const rows = await db.all<AssessmentRecord & { product_name: string; product_version: string }>(
    `SELECT a.*, p.name AS product_name, p.version AS product_version
     FROM assessments a JOIN products p ON p.id = a.product_id
     WHERE a.org_id = ? ${productId ? "AND a.product_id = ?" : ""}
     ORDER BY a.updated_at DESC`,
    productId ? [orgId, productId] : [orgId],
  );

  return rows.map((row) => {
    const snapshot = parseSnapshot(row.snapshot);
    return {
      ...row,
      status: row.status === "finalized" ? "finalized" : "draft",
      device_class: snapshot?.result.classification.deviceClass ?? null,
      verdict: snapshot?.result.verdict ?? null,
    };
  });
}

export async function getAssessment(orgId: string, id: string): Promise<AssessmentDetail | null> {
  const db = await getDb();
  const assessment = await db.first<AssessmentRecord>(
    `SELECT * FROM assessments WHERE id = ? AND org_id = ?`,
    [id, orgId],
  );
  if (!assessment) return null;

  const product = await db.first<ProductRecord>(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = ?`, [
    assessment.product_id,
  ]);
  if (!product) return null;

  const modules = await db.all<ModuleRecord>(
    `SELECT id, product_id, name, description, position, created_at FROM modules WHERE product_id = ? ORDER BY position, created_at`,
    [product.id],
  );
  const claims = await db.all<ClaimRecord>(
    `SELECT id, product_id, source_type, source_ref, text, medical_claim, created_at FROM claims WHERE product_id = ? ORDER BY created_at`,
    [product.id],
  );

  const analysis = await db.first<AnalysisRow>(
    `SELECT id, org_id, assessment_id, product_id, mode, provider, model, confidence, source_text, questions, notes, warning, created_at
     FROM analysis_runs WHERE assessment_id = ? AND org_id = ? ORDER BY created_at DESC LIMIT 1`,
    [id, orgId],
  );

  return {
    assessment: { ...assessment, status: assessment.status === "finalized" ? "finalized" : "draft" },
    product,
    modules,
    claims,
    answers: parseAnswers(assessment.answers),
    analysis: analysis
      ? {
          ...analysis,
          questions: parseStringArray(analysis.questions),
          notes: parseStringArray(analysis.notes),
          mode: analysis.mode === "ai" ? "ai" : "fallback",
          provider:
            analysis.provider === "anthropic" || analysis.provider === "openai"
              ? analysis.provider
              : "fallback",
          confidence:
            analysis.confidence === "high" || analysis.confidence === "medium"
              ? analysis.confidence
              : "low",
        }
      : null,
  };
}

export async function saveModuleAnswers(
  orgId: string,
  assessmentId: string,
  moduleId: string,
  answers: ModuleAnswers,
  userId: string,
): Promise<void> {
  const db = await getDb();
  const assessment = await db.first<{ answers: string; product_id: string }>(
    `SELECT answers, product_id FROM assessments WHERE id = ? AND org_id = ?`,
    [assessmentId, orgId],
  );
  if (!assessment) return;
  const owned = await db.first<{ id: string }>(
    `SELECT id FROM modules WHERE id = ? AND product_id = ?`,
    [moduleId, assessment.product_id],
  );
  if (!owned) return;

  const all = parseAnswers(assessment.answers);
  all[moduleId] = answers;
  await db.run(`UPDATE assessments SET answers = ?, updated_by = ?, updated_at = ? WHERE id = ?`, [
    JSON.stringify(all),
    userId,
    nowIso(),
    assessmentId,
  ]);
}

export async function finalizeAssessment(
  orgId: string,
  assessmentId: string,
  userId: string,
  payload: { input: AssessmentInput; result: AssessmentResult },
): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  await db.run(
    `UPDATE assessments SET status = 'finalized', snapshot = ?, updated_by = ?, updated_at = ?, finalized_at = ? WHERE id = ? AND org_id = ?`,
    [JSON.stringify({ ...payload, generatedAt: now }), userId, now, now, assessmentId, orgId],
  );
}

export async function reopenAssessment(orgId: string, assessmentId: string, userId: string): Promise<void> {
  const db = await getDb();
  await db.run(
    `UPDATE assessments SET status = 'draft', updated_by = ?, updated_at = ? WHERE id = ? AND org_id = ?`,
    [userId, nowIso(), assessmentId, orgId],
  );
}

export async function deleteAssessment(orgId: string, assessmentId: string): Promise<void> {
  const db = await getDb();
  await db.run(`DELETE FROM assessments WHERE id = ? AND org_id = ?`, [assessmentId, orgId]);
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  created_at: string;
  last_login_at: string | null;
}

export async function listTeam(orgId: string): Promise<TeamMember[]> {
  const db = await getDb();
  return db.all<TeamMember>(
    `SELECT id, name, email, role, created_at, last_login_at FROM users WHERE org_id = ? ORDER BY created_at`,
    [orgId],
  );
}

export async function countOrgUsers(orgId: string): Promise<number> {
  const db = await getDb();
  const row = await db.first<{ n: number }>(`SELECT COUNT(*) AS n FROM users WHERE org_id = ?`, [orgId]);
  return row?.n ?? 0;
}
