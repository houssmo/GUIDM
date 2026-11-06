import { getDb, newId, nowIso } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import {
  addClaim,
  addModule,
  buildInput,
  createAssessment,
  createProduct,
  finalizeAssessment,
  getProduct,
} from "@/lib/data";
import { assess } from "@/lib/engine";
import type { AssessmentInput, ModuleAnswers } from "@/lib/engine";

const SEED_VERSION = "2026.11.1";

const globalForSeed = globalThis as unknown as { __guidmSeedPromise?: Promise<void> };

async function seed(): Promise<void> {
  const db = await getDb();

  const meta = await db.first<{ value: string }>(`SELECT value FROM app_meta WHERE key = 'seed_version'`);
  if (meta?.value === SEED_VERSION) return;

  const users = await db.first<{ n: number }>(`SELECT COUNT(*) AS n FROM users`);
  if ((users?.n ?? 0) > 0) {
    await db.run(`INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seed_version', ?)`, [SEED_VERSION]);
    return;
  }

  const orgId = newId();
  const adminId = newId();
  const memberId = newId();
  const now = nowIso();
  const passwordHash = await hashPassword("Guidm2026!");

  await db.run(`INSERT INTO organizations (id, name, created_at) VALUES (?, ?, ?)`, [
    orgId,
    "MediSoft Labs (démonstration)",
    now,
  ]);

  await db.run(
    `INSERT INTO users (id, org_id, email, password_hash, name, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [adminId, orgId, "demo@guidm.fr", passwordHash, "Camille Roux", "admin", now],
  );
  await db.run(
    `INSERT INTO users (id, org_id, email, password_hash, name, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [memberId, orgId, "yanis@guidm.fr", passwordHash, "Yanis Benali", "member", now],
  );

  const productOne = await createProduct({
    orgId,
    userId: adminId,
    name: "PneumoIA",
    manufacturer: "MediSoft Labs",
    version: "2.3",
    description:
      "Plateforme de lecture d'images thoraciques : détection assistée de nodules, poste de lecture, facturation.",
    intendedPurpose:
      "Aider le radiologue à détecter et caractériser les nodules pulmonaires sur les scanners thoraciques, sans se substituer à sa lecture.",
    isIvd: false,
    measuringFunction: false,
    sterile: false,
    claimsConsistency: "partial",
  });
  const detection = await addModule(
    productOne,
    "Détection assistée de nodules",
    "Analyse les séries de scanners et met en évidence les zones suspectes avec un score de confiance.",
  );
  const viewer = await addModule(productOne, "Poste de lecture", "Affichage, mesure et annotation des images.");
  const billing = await addModule(
    productOne,
    "Facturation et reporting d'activité",
    "Gestion administrative des actes et des factures.",
  );
  await addClaim({
    productId: productOne,
    sourceType: "notice",
    sourceRef: "Notice 2.3, p. 4",
    text: "Aide à la détection des nodules pulmonaires ; la décision diagnostique reste celle du radiologue.",
    medicalClaim: true,
  });
  await addClaim({
    productId: productOne,
    sourceType: "website",
    sourceRef: "Page produit",
    text: "Détecte les nodules et hiérarchise les examens prioritaires.",
    medicalClaim: true,
  });
  await addClaim({
    productId: productOne,
    sourceType: "brochure",
    sourceRef: "Plaquette commerciale",
    text: "Réduit le temps de lecture de 30 %.",
    medicalClaim: false,
  });

  const productTwo = await createProduct({
    orgId,
    userId: adminId,
    name: "CardioLink",
    manufacturer: "MediSoft Labs",
    version: "1.4",
    description:
      "Télésurveillance de l'insuffisance cardiaque : collecte des mesures à domicile, alertes de décompensation, messagerie soignants.",
    intendedPurpose:
      "Surveiller à distance le poids, la pression artérielle et la saturation des patients insuffisants cardiaques, et alerter l'équipe soignante en cas de dégradation.",
    isIvd: false,
    measuringFunction: false,
    sterile: false,
    claimsConsistency: "consistent",
  });
  const alerts = await addModule(
    productTwo,
    "Alertes de décompensation",
    "Analyse les mesures et déclenche une alerte lorsque les seuils configurés sont franchis.",
  );
  await addModule(productTwo, "Collecte des mesures", "Réception et stockage des mesures transmises par les objets connectés.");
  await addModule(productTwo, "Messagerie soignants", "Échanges texte entre le patient et l'équipe de télésurveillance.");
  await addClaim({
    productId: productTwo,
    sourceType: "notice",
    sourceRef: "Notice 1.4",
    text: "Surveillance à distance des paramètres vitaux et alerte en cas de variation nécessitant une action immédiate.",
    medicalClaim: true,
  });

  const productThree = await createProduct({
    orgId,
    userId: adminId,
    name: "Insulino",
    manufacturer: "MediSoft Labs",
    version: "0.9",
    description:
      "Aide à la gestion du diabète de type 1 : recommandation de dose et pilotage d'une pompe à insuline en boucle fermée.",
    intendedPurpose:
      "Calculer et ajuster automatiquement la dose d'insuline administrée par pompe à partir de la glycémie continue.",
    isIvd: false,
    measuringFunction: false,
    sterile: false,
    claimsConsistency: "inconsistent",
  });
  const dosing = await addModule(
    productThree,
    "Recommandation de dose",
    "Calcule une dose suggérée à partir de la glycémie, des repas et de l'activité.",
  );
  const pump = await addModule(
    productThree,
    "Pilotage de la pompe",
    "Commande la pompe à insuline en boucle fermée à partir des mesures continues.",
  );
  await addClaim({
    productId: productThree,
    sourceType: "app_store",
    sourceRef: "Fiche boutique",
    text: "Automatise la gestion de l'insuline et réduit les hypoglycémies.",
    medicalClaim: true,
  });

  const productFour = await createProduct({
    orgId,
    userId: adminId,
    name: "CabinetFlow",
    manufacturer: "MediSoft Labs",
    version: "3.1",
    description: "Gestion des rendez-vous, des salles et de la facturation d'un cabinet de radiologie.",
    intendedPurpose: "Organiser l'activité administrative du cabinet.",
    isIvd: false,
    measuringFunction: false,
    sterile: false,
    claimsConsistency: "consistent",
  });
  await addModule(productFour, "Agenda et ressources", "Planification des créneaux et des salles.");
  await addClaim({
    productId: productFour,
    sourceType: "website",
    sourceRef: "Page produit",
    text: "Simplifie la gestion du cabinet.",
    medicalClaim: false,
  });

  const moduleAnswers: Record<string, ModuleAnswers> = {
    [detection]: {
      role: "independent",
      purpose: "diagnosis",
      purposeStatement:
        "Mettre en évidence les nodules pulmonaires sur les scanners thoraciques et proposer un score de confiance au radiologue.",
      dataAction: "interpretation",
      significance: "informs",
      harm: "serious",
      monitors: false,
      vital: false,
      immediateDanger: false,
      drivenDeviceClass: "unknown",
      closedLoop: false,
      contraception: false,
      necessaryForMedical: false,
      interfaces: "Connecteur DICOM vers le PACS ; réception des séries et envoi des annotations.",
      aiUsed: true,
    },
    [alerts]: {
      role: "independent",
      purpose: "monitoring",
      purposeStatement:
        "Surveiller le poids, la pression artérielle et la saturation à domicile et alerter l'équipe en cas de dégradation.",
      dataAction: "interpretation",
      significance: "none",
      harm: "serious",
      monitors: true,
      vital: true,
      immediateDanger: true,
      drivenDeviceClass: "unknown",
      closedLoop: false,
      contraception: false,
      necessaryForMedical: false,
      interfaces: "Objets connectés (Bluetooth), messagerie interne.",
      aiUsed: false,
    },
    [dosing]: {
      role: "independent",
      purpose: "therapy",
      purposeStatement:
        "Calculer une dose d'insuline suggérée au patient à partir de la glycémie continue et des repas.",
      dataAction: "recommendation",
      significance: "determines",
      harm: "serious",
      monitors: false,
      vital: false,
      immediateDanger: false,
      drivenDeviceClass: "unknown",
      closedLoop: false,
      contraception: false,
      necessaryForMedical: false,
      interfaces: "Capteur de glycémie continue, journal des repas.",
      aiUsed: false,
    },
    [pump]: {
      role: "driving",
      purpose: "therapy",
      purposeStatement:
        "Piloter la pompe à insuline en boucle fermée à partir des mesures de glycémie continue.",
      dataAction: "recommendation",
      significance: "determines",
      harm: "serious",
      monitors: true,
      vital: true,
      immediateDanger: true,
      drivenDeviceClass: "IIb",
      closedLoop: true,
      contraception: false,
      necessaryForMedical: false,
      interfaces: "Pompe à insuline (liaison sans fil), capteur de glycémie.",
      aiUsed: false,
    },
    [viewer]: {
      role: "enabling",
      purpose: "none",
      purposeStatement: "Afficher les images et permettre la mesure sans interprétation automatique.",
      dataAction: "storage",
      significance: "none",
      harm: "none",
      monitors: false,
      vital: false,
      immediateDanger: false,
      drivenDeviceClass: "unknown",
      closedLoop: false,
      contraception: false,
      necessaryForMedical: true,
      interfaces: "PACS, connecteur DICOM.",
      aiUsed: false,
    },
    [billing]: {
      role: "non_medical",
      purpose: "none",
      purposeStatement: "Éditer les factures et les rapports d'activité du service.",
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
      interfaces: "Applicatif de facturation de l'établissement.",
      aiUsed: false,
    },
  };

  const productDetail = await getProduct(orgId, productOne);
  if (productDetail) {
    const analysisId = await createAssessment(orgId, productOne, adminId);
    const input: AssessmentInput = buildInput(
      productDetail,
      productDetail.modules,
      productDetail.claims,
      moduleAnswers,
    );
    const result = assess(input);
    await finalizeAssessment(orgId, analysisId, adminId, { input, result });
  }

  void productTwo;
  void productThree;
  void productFour;
  void memberId;

  await db.run(`INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seed_version', ?)`, [SEED_VERSION]);
}

/** Crée le locataire de démonstration une seule fois par base. */
export async function ensureSeed(): Promise<void> {
  if (!globalForSeed.__guidmSeedPromise) {
    globalForSeed.__guidmSeedPromise = seed().catch((error) => {
      globalForSeed.__guidmSeedPromise = undefined;
      throw error;
    });
  }
  return globalForSeed.__guidmSeedPromise;
}
