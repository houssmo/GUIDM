"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import { MAX_FICHE_CHARS, analyseFiche } from "@/lib/analysis";
import { createProductFromAnalysis } from "@/lib/data";

export async function analyseFicheAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const fiche = String(formData.get("fiche") ?? "").trim();

  if (fiche.length < 100) {
    redirect(
      `/app/analyser?erreur=${encodeURIComponent("La fiche semble trop courte : collez la fiche complète, pas seulement un titre.")}`,
    );
  }
  if (fiche.length > MAX_FICHE_CHARS) {
    redirect(
      `/app/analyser?erreur=${encodeURIComponent(`La fiche dépasse ${MAX_FICHE_CHARS} caractères. Découpez-la ou retirez les annexes inutiles.`)}`,
    );
  }

  let result;
  try {
    result = await analyseFiche(fiche);
  } catch {
    redirect(
      `/app/analyser?erreur=${encodeURIComponent("L'analyse n'a pas pu aboutir. Vérifiez que la fiche contient bien une description et une architecture fonctionnelle.")}`,
    );
  }

  let created;
  try {
    created = await createProductFromAnalysis({
      orgId: user.orgId,
      userId: user.id,
      sourceText: fiche,
      result,
    });
  } catch {
    redirect(
      `/app/analyser?erreur=${encodeURIComponent("Le dossier n'a pas pu être créé. Réessayez avec une fiche plus courte.")}`,
    );
  }

  await logAudit({
    orgId: user.orgId,
    userId: user.id,
    actorName: user.name,
    action: "analyse automatique d'une fiche",
    entityType: "assessment",
    entityId: created.assessmentId,
    detail: `${created.reference} · ${result.mode === "ai" ? "IA" : "déterministe"} · ${result.model}`,
  });

  revalidatePath("/app/evaluations");
  revalidatePath("/app/produits");
  redirect(
    `/app/evaluations/${created.assessmentId}?ok=${encodeURIComponent(
      result.mode === "ai"
        ? "Fiche analysée. Vérifiez les extraits et les points signalés avant de finaliser."
        : "Fiche lue en mode déterministe. Vérifiez les modules et les points signalés avant de finaliser.",
    )}#analyse`,
  );
}
