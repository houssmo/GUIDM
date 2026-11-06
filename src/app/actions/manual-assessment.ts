"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import {
  MANUAL_CLAIMED_STATUSES,
  MANUAL_HARM_LEVELS,
  MANUAL_INTERACTIONS,
  MANUAL_NATURES,
  buildManualAssessment,
  type ManualClaimedStatus,
  type ManualClinicalHarm,
  type ManualHardwareInteraction,
  type ManualSoftwareNature,
} from "@/lib/manual-evaluation";
import { createProductFromManualAssessment } from "@/lib/data";

interface ManualAssessmentState {
  error?: string;
}

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function oneOf<T extends string>(value: string, allowed: readonly T[]): T | null {
  return (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

export async function evaluateManualProductAction(
  _previousState: ManualAssessmentState,
  formData: FormData,
): Promise<ManualAssessmentState> {
  const user = await requireUser();
  const name = text(formData, "name");
  const manufacturer = text(formData, "manufacturer");
  const claimsText = text(formData, "claims");
  const context = text(formData, "context");
  const claimedStatus = oneOf(text(formData, "claimedStatus"), MANUAL_CLAIMED_STATUSES);
  const interaction = oneOf(text(formData, "interaction"), MANUAL_INTERACTIONS);
  const harm = oneOf(text(formData, "harm"), MANUAL_HARM_LEVELS);
  const healthProfessional = text(formData, "healthProfessional");
  const natures = [
    ...new Set(
      formData
        .getAll("nature")
        .map((value) => String(value))
        .filter((value): value is ManualSoftwareNature =>
          (MANUAL_NATURES as readonly string[]).includes(value),
        ),
    ),
  ];

  if (name.length < 2) return { error: "Le nom du produit est requis (2 caractères minimum)." };
  if (name.length > 120) return { error: "Le nom du produit ne doit pas dépasser 120 caractères." };
  if (manufacturer.length > 160) {
    return { error: "Le nom de l'éditeur ne doit pas dépasser 160 caractères." };
  }
  if (claimsText.length < 10) {
    return { error: "Décrivez au moins une revendication (10 caractères minimum)." };
  }
  if (claimsText.length > 4_000) {
    return { error: "Les revendications ne doivent pas dépasser 4 000 caractères." };
  }
  if (context.length < 3) return { error: "La cible et le contexte d'usage sont requis." };
  if (context.length > 600) {
    return { error: "La cible et le contexte d'usage ne doivent pas dépasser 600 caractères." };
  }
  if (!claimedStatus) return { error: "Sélectionnez le statut actuellement revendiqué par l'éditeur." };
  if (healthProfessional !== "yes" && healthProfessional !== "no") {
    return { error: "Indiquez si un professionnel de santé intervient dans la boucle d'action." };
  }
  if (natures.length === 0) {
    return { error: "Cochez au moins une nature du traitement logiciel." };
  }
  if (!interaction) {
    return { error: "Sélectionnez le mode d'interaction avec un dispositif matériel." };
  }
  if (!harm) return { error: "Sélectionnez l'impact potentiel d'une erreur du logiciel." };

  const draft = buildManualAssessment({
    name,
    manufacturer,
    claimedStatus: claimedStatus as ManualClaimedStatus,
    claimsText,
    context,
    healthProfessional: healthProfessional === "yes",
    natures,
    interaction: interaction as ManualHardwareInteraction,
    harm: harm as ManualClinicalHarm,
  });

  let created;
  try {
    created = await createProductFromManualAssessment({
      orgId: user.orgId,
      userId: user.id,
      draft,
    });
  } catch {
    return {
      error: "Le dossier n'a pas pu être créé. Vérifiez les informations saisies et réessayez.",
    };
  }

  await logAudit({
    orgId: user.orgId,
    userId: user.id,
    actorName: user.name,
    action: "évaluation manuelle d'un produit",
    entityType: "assessment",
    entityId: created.assessmentId,
    detail: `${created.reference} · saisie guidée`,
  });

  revalidatePath("/app");
  revalidatePath("/app/evaluations");
  revalidatePath("/app/produits");
  redirect(
    `/app/evaluations/${created.assessmentId}?ok=${encodeURIComponent(
      "Évaluation créée. Vérifiez la qualification et les points signalés avant de finaliser.",
    )}`,
  );
}
