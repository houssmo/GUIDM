"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import { similarName } from "@/lib/generation/names";
import {
  addClaim,
  addModule,
  createAssessment,
  createProduct,
  deleteClaim,
  deleteModule,
  deleteProduct,
  getProduct,
  updateClaim,
  updateModule,
  updateProduct,
} from "@/lib/data";

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function flag(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

function claimNature(formData: FormData): boolean {
  const value = text(formData, "medicalClaim").toLowerCase();
  return value === "medical" || value === "on" || value === "true" || value === "1";
}

function consistency(formData: FormData): string {
  const value = text(formData, "claimsConsistency");
  return ["consistent", "partial", "inconsistent", "unknown"].includes(value) ? value : "unknown";
}

export async function createProductAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const name = text(formData, "name");
  if (name.length < 2) {
    redirect(`/app/produits/nouveau?erreur=${encodeURIComponent("Le nom du produit est requis.")}`);
  }

  const id = await createProduct({
    orgId: user.orgId,
    userId: user.id,
    name,
    manufacturer: text(formData, "manufacturer"),
    version: text(formData, "version"),
    description: text(formData, "description"),
    intendedPurpose: text(formData, "intendedPurpose"),
    isIvd: flag(formData, "isIvd"),
    measuringFunction: flag(formData, "measuringFunction"),
    sterile: flag(formData, "sterile"),
    claimsConsistency: consistency(formData),
  });

  await logAudit({
    orgId: user.orgId,
    userId: user.id,
    actorName: user.name,
    action: "création de produit",
    entityType: "product",
    entityId: id,
    detail: name,
  });

  redirect(`/app/produits/${id}`);
}

export async function updateProductAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const productId = text(formData, "productId");
  const name = text(formData, "name");
  if (!productId || name.length < 2) {
    redirect(`/app/produits/${productId}?erreur=${encodeURIComponent("Le nom du produit est requis.")}`);
  }

  await updateProduct(user.orgId, productId, {
    name,
    manufacturer: text(formData, "manufacturer"),
    version: text(formData, "version"),
    description: text(formData, "description"),
    intendedPurpose: text(formData, "intendedPurpose"),
    isIvd: flag(formData, "isIvd"),
    measuringFunction: flag(formData, "measuringFunction"),
    sterile: flag(formData, "sterile"),
    claimsConsistency: consistency(formData),
  });

  await logAudit({
    orgId: user.orgId,
    userId: user.id,
    actorName: user.name,
    action: "mise à jour de produit",
    entityType: "product",
    entityId: productId,
    detail: name,
  });

  revalidatePath(`/app/produits/${productId}`);
  redirect(`/app/produits/${productId}?ok=${encodeURIComponent("Produit mis à jour.")}`);
}

export async function deleteProductAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const productId = text(formData, "productId");
  await deleteProduct(user.orgId, productId);
  await logAudit({
    orgId: user.orgId,
    userId: user.id,
    actorName: user.name,
    action: "suppression de produit",
    entityType: "product",
    entityId: productId,
  });
  redirect("/app/produits");
}

export async function addModuleAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const productId = text(formData, "productId");
  const name = text(formData, "name");
  if (!productId || name.length < 2) {
    redirect(`/app/produits/${productId}?erreur=${encodeURIComponent("Le nom du module est requis.")}`);
  }

  const product = await getProduct(user.orgId, productId);
  const duplicate = product?.modules.find((module) => similarName(module.name, name));
  if (duplicate) {
    redirect(
      `/app/produits/${productId}?erreur=${encodeURIComponent(`Un module proche existe déjà : « ${duplicate.name} ». Modifiez-le plutôt que d'en créer un second.`)}#modules`,
    );
  }

  await addModule(productId, name, text(formData, "description"));
  await logAudit({
    orgId: user.orgId,
    userId: user.id,
    actorName: user.name,
    action: "ajout de module",
    entityType: "product",
    entityId: productId,
    detail: name,
  });
  revalidatePath(`/app/produits/${productId}`);
  redirect(`/app/produits/${productId}?ok=${encodeURIComponent("Module ajouté.")}`);
}

export async function updateModuleAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const productId = text(formData, "productId");
  const moduleId = text(formData, "moduleId");
  const name = text(formData, "name");
  if (!moduleId || name.length < 2) {
    redirect(`/app/produits/${productId}?erreur=${encodeURIComponent("Le nom du module est requis.")}`);
  }
  await updateModule(user.orgId, moduleId, name, text(formData, "description"));
  revalidatePath(`/app/produits/${productId}`);
  redirect(`/app/produits/${productId}?ok=${encodeURIComponent("Module mis à jour.")}`);
}

export async function deleteModuleAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const productId = text(formData, "productId");
  const moduleId = text(formData, "moduleId");
  await deleteModule(user.orgId, moduleId);
  await logAudit({
    orgId: user.orgId,
    userId: user.id,
    actorName: user.name,
    action: "suppression de module",
    entityType: "product",
    entityId: productId,
    detail: moduleId,
  });
  revalidatePath(`/app/produits/${productId}`);
  redirect(`/app/produits/${productId}?ok=${encodeURIComponent("Module supprimé.")}`);
}

export async function addClaimAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const productId = text(formData, "productId");
  const claimText = text(formData, "text");
  if (!productId || claimText.length < 3) {
    redirect(`/app/produits/${productId}?erreur=${encodeURIComponent("La revendication est vide.")}`);
  }

  await addClaim({
    productId,
    sourceType: text(formData, "sourceType") || "other",
    sourceRef: text(formData, "sourceRef"),
    text: claimText,
    medicalClaim: claimNature(formData),
  });
  revalidatePath(`/app/produits/${productId}`);
  redirect(`/app/produits/${productId}?ok=${encodeURIComponent("Revendication ajoutée.")}`);
}

export async function updateClaimAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const productId = text(formData, "productId");
  await updateClaim(user.orgId, text(formData, "claimId"), claimNature(formData));
  await logAudit({
    orgId: user.orgId,
    userId: user.id,
    actorName: user.name,
    action: "mise à jour d'une revendication",
    entityType: "product",
    entityId: productId,
    detail: text(formData, "claimId"),
  });
  revalidatePath(`/app/produits/${productId}`);
  redirect(`/app/produits/${productId}?ok=${encodeURIComponent("Nature de la revendication mise à jour.")}`);
}

export async function deleteClaimAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const productId = text(formData, "productId");
  await deleteClaim(user.orgId, text(formData, "claimId"));
  revalidatePath(`/app/produits/${productId}`);
  redirect(`/app/produits/${productId}?ok=${encodeURIComponent("Revendication supprimée.")}`);
}

export async function startAssessmentAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const productId = text(formData, "productId");
  const id = await createAssessment(user.orgId, productId, user.id);
  await logAudit({
    orgId: user.orgId,
    userId: user.id,
    actorName: user.name,
    action: "ouverture d'un dossier",
    entityType: "assessment",
    entityId: id,
    detail: productId,
  });
  redirect(`/app/evaluations/${id}`);
}
