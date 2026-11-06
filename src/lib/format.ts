export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function todayLong(): string {
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

export const VERDICT_LABELS: Record<string, string> = {
  mdsW: "Logiciel-dispositif médical",
  partly_mdsw: "Périmètre partiel",
  not_mdsw: "Hors champ du MDR",
  ivd: "Relève de l'IVDR",
  undetermined: "Qualification à compléter",
};

export const CONSISTENCY_LABELS: Record<string, string> = {
  consistent: "Cohérentes",
  partial: "Partiellement cohérentes",
  inconsistent: "Incohérentes",
  unknown: "Non vérifiées",
};

export const SOURCE_TYPE_LABELS: Record<string, string> = {
  notice: "Notice",
  website: "Site web",
  app_store: "Boutique d'applications",
  brochure: "Plaquette",
  other: "Autre support",
};

export const ROLE_OPTIONS = [
  { value: "independent", label: "Autonome, finalité médicale propre" },
  { value: "driving", label: "Pilote ou influence un dispositif" },
  { value: "accessory", label: "Accessoire d'un dispositif" },
  { value: "enabling", label: "Nécessaire au DM, sans finalité propre" },
  { value: "non_medical", label: "Sans lien avec la finalité médicale" },
];

export const PURPOSE_OPTIONS = [
  { value: "diagnosis", label: "Diagnostic / aide au diagnostic" },
  { value: "therapy", label: "Décision thérapeutique / prescription" },
  { value: "monitoring", label: "Surveillance d'un processus physiologique" },
  { value: "prevention", label: "Prévention / prédiction / pronostic" },
  { value: "alleviation", label: "Traitement / soulagement / compensation" },
  { value: "other_medical", label: "Autre finalité médicale" },
  { value: "none", label: "Aucune finalité médicale" },
];

export const ACTION_OPTIONS = [
  { value: "storage", label: "Stockage, archivage, affichage brut" },
  { value: "search", label: "Recherche simple de dossiers" },
  { value: "communication", label: "Transmission, messagerie" },
  { value: "compression", label: "Compression sans perte" },
  { value: "analysis", label: "Calcul, analyse de données médicales" },
  { value: "interpretation", label: "Interprétation, suggestion, alerte" },
  { value: "recommendation", label: "Recommandation d'action / décision" },
];

export const SIGNIFICANCE_OPTIONS = [
  { value: "none", label: "Information non utilisée pour une décision médicale" },
  { value: "informs", label: "Éclaire la décision" },
  { value: "drives", label: "Conduit fortement la décision" },
  { value: "determines", label: "Détermine la décision" },
];

export const HARM_OPTIONS = [
  { value: "none", label: "Aucune atteinte identifiable" },
  { value: "minor", label: "Atteinte mineure, réversible" },
  { value: "serious", label: "Grave détérioration de l'état de santé" },
  { value: "surgical", label: "Intervention chirurgicale" },
  { value: "irreversible", label: "Détérioration irréversible" },
  { value: "death", label: "Mort" },
];

export const CLASS_OPTIONS = [
  { value: "I", label: "Classe I" },
  { value: "IIa", label: "Classe IIa" },
  { value: "IIb", label: "Classe IIb" },
  { value: "III", label: "Classe III" },
  { value: "unknown", label: "Non renseignée" },
];
