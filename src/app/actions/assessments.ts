"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import {
  addModule,
  buildInput,
  defaultAnswers,
  deleteModule,
  finalizeAssessment,
  getAssessment,
  reopenAssessment,
  saveModuleAnswers,
  deleteAssessment,
  updateModule,
} from "@/lib/data";
import { assess } from "@/lib/engine";
import { deduceModuleAnswers } from "@/lib/deduction";
import type { DataAction, DecisionSignificance, DeviceClass, HarmLevel, ModuleAnswers, ModulePurpose, ModuleRole } from "@/lib/engine";

const ROLES: ModuleRole[] = ["independent", "driving", "accessory", "enabling", "non_medical"];
const PURPOSES: ModulePurpose[] = [
  "diagnosis",
  "therapy",
  "monitoring",
  "prevention",
  "alleviation",
  "other_medical",
  "none",
];
const ACTIONS: DataAction[] = ["storage", "search", "communication", "compression", "analysis", "interpretation", "recommendation"];
const SIGNIFICANCE: DecisionSignificance[] = ["none", "informs", "drives", "determines"];
const HARM: HarmLevel[] = ["none", "minor", "serious", "surgical", "irreversible", "death"];
const CLASSES: Array<DeviceClass | "unknown"> = ["I", "IIa", "IIb", "III", "unknown"];

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function flag(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

function oneOf<T extends string>(value: string, allowed: readonly T[], fallback: T): T {
  return (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function jsonArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string").slice(0, 8)
      : [];
  } catch {
    return [];
  }
}

export async function saveModuleAnswersAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const assessmentId = text(formData, "assessmentId");
  const moduleId = text(formData, "moduleId");

  const answers: ModuleAnswers = {
    role: oneOf(text(formData, "role"), ROLES, "independent"),
    purpose: oneOf(text(formData, "purpose"), PURPOSES, "none"),
    purposeStatement: text(formData, "purposeStatement"),
    dataAction: oneOf(text(formData, "dataAction"), ACTIONS, "storage"),
    significance: oneOf(text(formData, "significance"), SIGNIFICANCE, "none"),
    harm: oneOf(text(formData, "harm"), HARM, "none"),
    monitors: flag(formData, "monitors"),
    vital: flag(formData, "vital"),
    immediateDanger: flag(formData, "immediateDanger"),
    drivenDeviceClass: oneOf(text(formData, "drivenDeviceClass"), CLASSES, "unknown"),
    closedLoop: flag(formData, "closedLoop"),
    contraception: flag(formData, "contraception"),
    necessaryForMedical: flag(formData, "necessaryForMedical"),
    interfaces: text(formData, "interfaces"),
    aiUsed: flag(formData, "aiUsed"),
    evidence: text(formData, "evidence"),
    uncertainties: jsonArray(text(formData, "uncertainties")),
  };

  await saveModuleAnswers(user.orgId, assessmentId, moduleId, answers, user.id);
  await logAudit({
    orgId: user.orgId,
    userId: user.id,
    actorName: user.name,
    action: "enregistrement des réponses",
    entityType: "assessment",
    entityId: assessmentId,
    detail: moduleId,
  });

  revalidatePath(`/app/evaluations/${assessmentId}`);
  redirect(`/app/evaluations/${assessmentId}?ok=${encodeURIComponent("Réponses enregistrées.")}#module-${moduleId}`);
}

export async function deduceModuleAnswersAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const assessmentId = text(formData, "assessmentId");
  const detail = await getAssessment(user.orgId, assessmentId);
  if (!detail) redirect("/app/evaluations");
  if (detail.assessment.status === "finalized") {
    redirect(
      `/app/evaluations/${assessmentId}?erreur=${encodeURIComponent("Rouvrez le dossier avant de déduire les réponses.")}`,
    );
  }
  if (detail.modules.length === 0) {
    redirect(
      `/app/evaluations/${assessmentId}?erreur=${encodeURIComponent("Décrivez au moins un module avant de déduire les réponses.")}#modules`,
    );
  }

  const pending = detail.modules.filter((module) => !detail.answers[module.id]);
  if (pending.length === 0) {
    redirect(
      `/app/evaluations/${assessmentId}?erreur=${encodeURIComponent("Tous les modules ont déjà un questionnaire : déduisez de nouvelles réponses après avoir retiré un module ou rouvert le dossier.")}#modules`,
    );
  }

  const result = await deduceModuleAnswers({
    product: {
      name: detail.product.name,
      description: detail.product.description,
      intendedPurpose: detail.product.intended_purpose,
      claims: detail.claims.map((claim) => ({
        text: claim.text,
        medicalClaim: claim.medical_claim === 1,
      })),
    },
    modules: pending.map((module) => ({
      id: module.id,
      name: module.name,
      description: module.description,
    })),
  });

  let saved = 0;
  for (const proposed of result.modules) {
    if (detail.answers[proposed.moduleId]) continue;
    await saveModuleAnswers(
      user.orgId,
      assessmentId,
      proposed.moduleId,
      {
        ...defaultAnswers(),
        ...proposed.answers,
        evidence: proposed.evidence,
        uncertainties: proposed.uncertainties,
        deduced: true,
      },
      user.id,
    );
    saved += 1;
  }

  await logAudit({
    orgId: user.orgId,
    userId: user.id,
    actorName: user.name,
    action: "déduction des réponses des modules",
    entityType: "assessment",
    entityId: assessmentId,
    detail: `${saved} module(s) · ${result.mode === "ai" ? "IA" : "déterministe"} · ${result.model}`,
  });

  revalidatePath(`/app/evaluations/${assessmentId}`);
  if (saved === 0) {
    redirect(
      `/app/evaluations/${assessmentId}?erreur=${encodeURIComponent("Aucune réponse n'a pu être proposée pour les modules en attente.")}#modules`,
    );
  }

  const message =
    result.mode === "ai"
      ? `Réponses proposées pour ${saved} module${saved > 1 ? "s" : ""} (${result.model}). Vérifiez chaque extrait avant de finaliser.`
      : `Réponses proposées pour ${saved} module${saved > 1 ? "s" : ""} par la lecture déterministe. Vérifiez chaque extrait avant de finaliser.`;
  redirect(`/app/evaluations/${assessmentId}?ok=${encodeURIComponent(message)}#modules`);
}

export async function addAssessmentModuleAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const assessmentId = text(formData, "assessmentId");
  const detail = await getAssessment(user.orgId, assessmentId);
  if (!detail) redirect("/app/evaluations");
  const name = text(formData, "name");
  if (name.length < 2) {
    redirect(`/app/evaluations/${assessmentId}?erreur=${encodeURIComponent("Le nom du module est requis.")}#modules`);
  }
  await addModule(detail.product.id, name, text(formData, "description"));
  revalidatePath(`/app/evaluations/${assessmentId}`);
  redirect(`/app/evaluations/${assessmentId}?ok=${encodeURIComponent("Module ajouté.")}#modules`);
}

export async function updateAssessmentModuleAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const assessmentId = text(formData, "assessmentId");
  const moduleId = text(formData, "moduleId");
  const name = text(formData, "name");
  if (name.length < 2) {
    redirect(`/app/evaluations/${assessmentId}?erreur=${encodeURIComponent("Le nom du module est requis.")}#module-${moduleId}`);
  }
  await updateModule(user.orgId, moduleId, name, text(formData, "description"));
  revalidatePath(`/app/evaluations/${assessmentId}`);
  redirect(`/app/evaluations/${assessmentId}?ok=${encodeURIComponent("Module mis à jour.")}#module-${moduleId}`);
}

export async function deleteAssessmentModuleAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const assessmentId = text(formData, "assessmentId");
  await deleteModule(user.orgId, text(formData, "moduleId"));
  revalidatePath(`/app/evaluations/${assessmentId}`);
  redirect(`/app/evaluations/${assessmentId}?ok=${encodeURIComponent("Module retiré.")}#modules`);
}

export async function finalizeAssessmentAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const assessmentId = text(formData, "assessmentId");
  const detail = await getAssessment(user.orgId, assessmentId);
  if (!detail) redirect("/app/evaluations");

  if (detail.modules.length === 0) {
    redirect(`/app/evaluations/${assessmentId}?erreur=${encodeURIComponent("Décrivez au moins un module avant de finaliser.")}`);
  }
  const pending = detail.modules.filter((module) => !detail.answers[module.id]);
  if (pending.length > 0) {
    redirect(
      `/app/evaluations/${assessmentId}?erreur=${encodeURIComponent(
        `${pending.length} module${pending.length > 1 ? "s" : ""} sans questionnaire : renseignez-${pending.length > 1 ? "les" : "le"} avant de finaliser.`,
      )}#modules`,
    );
  }
  if (detail.product.intended_purpose.trim().length < 10) {
    redirect(`/app/evaluations/${assessmentId}?erreur=${encodeURIComponent("Renseignez la destination du produit avant de finaliser.")}`);
  }

  const input = buildInput(detail.product, detail.modules, detail.claims, detail.answers);
  const result = assess(input);
  await finalizeAssessment(user.orgId, assessmentId, user.id, { input, result });
  await logAudit({
    orgId: user.orgId,
    userId: user.id,
    actorName: user.name,
    action: "finalisation du dossier",
    entityType: "assessment",
    entityId: assessmentId,
    detail: `Classe ${result.classification.deviceClass ?? "non déterminée"}`,
  });

  revalidatePath(`/app/evaluations/${assessmentId}`);
  redirect(`/app/evaluations/${assessmentId}/rapport`);
}

export async function reopenAssessmentAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const assessmentId = text(formData, "assessmentId");
  await reopenAssessment(user.orgId, assessmentId, user.id);
  await logAudit({
    orgId: user.orgId,
    userId: user.id,
    actorName: user.name,
    action: "réouverture du dossier",
    entityType: "assessment",
    entityId: assessmentId,
  });
  revalidatePath(`/app/evaluations/${assessmentId}`);
  redirect(`/app/evaluations/${assessmentId}`);
}

export async function deleteAssessmentAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const assessmentId = text(formData, "assessmentId");
  await deleteAssessment(user.orgId, assessmentId);
  await logAudit({
    orgId: user.orgId,
    userId: user.id,
    actorName: user.name,
    action: "suppression de dossier",
    entityType: "assessment",
    entityId: assessmentId,
  });
  redirect("/app/evaluations");
}
