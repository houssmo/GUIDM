"use client";

import { useActionState, useState } from "react";
import { evaluateManualProductAction } from "@/app/actions/manual-assessment";
import { SubmitButton } from "@/components/submit-button";
import { Notice } from "@/components/ui";
import {
  MANUAL_CLAIMED_STATUSES,
  MANUAL_CLAIMED_STATUS_LABELS,
  MANUAL_HARM_LEVELS,
  MANUAL_INTERACTIONS,
  MANUAL_INTERACTION_LABELS,
  MANUAL_NATURES,
  MANUAL_NATURE_LABELS,
  type ManualClaimedStatus,
  type ManualClinicalHarm,
  type ManualHardwareInteraction,
  type ManualSoftwareNature,
} from "@/lib/manual-evaluation";

type FormValues = {
  name: string;
  manufacturer: string;
  claimedStatus: ManualClaimedStatus;
  claims: string;
  context: string;
  healthProfessional: "" | "yes" | "no";
  natures: ManualSoftwareNature[];
  interaction: ManualHardwareInteraction | "";
  harm: ManualClinicalHarm | "";
};

type HealthProfessional = FormValues["healthProfessional"];

const EMPTY_FORM: FormValues = {
  name: "",
  manufacturer: "",
  claimedStatus: "undetermined",
  claims: "",
  context: "",
  healthProfessional: "",
  natures: [],
  interaction: "",
  harm: "",
};

const EXAMPLE_FORM: FormValues = {
  name: "PneumoIA",
  manufacturer: "Atelier pédagogique GUIDM",
  claimedStatus: "undetermined",
  claims:
    "Aide à la détection des nodules pulmonaires sur les scanners thoraciques.\nLa décision diagnostique reste celle du radiologue.",
  context: "Radiologues en centre hospitalier, au moment de la lecture d'un scanner.",
  healthProfessional: "yes",
  natures: ["detection"],
  interaction: "standalone",
  harm: "serious",
};

const HARM_OPTIONS: Array<{ value: ManualClinicalHarm; label: string }> = [
  {
    value: "critical",
    label:
      "Risque de décès ou de détérioration irréversible de l'état de santé (ex. surdosage insuline/anticoagulant, arrêt cardiaque)",
  },
  {
    value: "serious",
    label:
      "Risque de détérioration grave de l'état de santé ou intervention chirurgicale urgente (ex. AVC évitable, interaction médicamenteuse sévère)",
  },
  { value: "clinical", label: "Décision clinique sans danger vital ou grave immédiat" },
  { value: "comfort", label: "Simple confort / information générale sans impact décisionnel direct" },
];

const NATURE_DESCRIPTIONS: Record<ManualSoftwareNature, string> = {
  storage: "Sans modification ni calcul sur les données.",
  calculation: "Traitement de données individuelles d'un patient.",
  detection: "Anomalie, dépistage, diagnostic ou alerte clinique.",
  dose: "Dose thérapeutique ou proposition d'adaptation de traitement.",
};

export function ManualAssessmentForm() {
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [state, formAction] = useActionState(evaluateManualProductAction, {});

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function toggleNature(nature: ManualSoftwareNature) {
    setValues((current) => ({
      ...current,
      natures: current.natures.includes(nature)
        ? current.natures.filter((item) => item !== nature)
        : [...current.natures, nature],
    }));
  }

  function selectHealthProfessional(value: HealthProfessional) {
    update("healthProfessional", value);
  }

  return (
    <form action={formAction} className="form">
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}

      <div className="form-section">
        <div className="manual-form-head">
          <div>
            <p className="eyebrow">1 · Identification du produit</p>
            <p className="muted tiny">Le dossier sera créé à partir de ces informations.</p>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            type="button"
            onClick={() => setValues(EXAMPLE_FORM)}
          >
            Pré-remplir avec un exemple de test
          </button>
        </div>

        <div className="form-grid">
          <label className="field">
            <span>Nom du produit / logiciel *</span>
            <input
              className="input"
              name="name"
              value={values.name}
              onChange={(event) => update("name", event.target.value)}
              maxLength={120}
              placeholder="Ex. PneumoIA"
              required
            />
          </label>
          <label className="field">
            <span>Éditeur / Fabricant</span>
            <input
              className="input"
              name="manufacturer"
              value={values.manufacturer}
              onChange={(event) => update("manufacturer", event.target.value)}
              maxLength={160}
              placeholder="Raison sociale"
            />
          </label>
        </div>

        <label className="field">
          <span>Statut actuellement revendiqué par l'éditeur *</span>
          <select
            className="select"
            name="claimedStatus"
            value={values.claimedStatus}
            onChange={(event) => update("claimedStatus", event.target.value as ManualClaimedStatus)}
            required
          >
            {MANUAL_CLAIMED_STATUSES.map((status) => (
              <option key={status} value={status}>
                {MANUAL_CLAIMED_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
          <small>
            Ce statut est confronté aux fonctions et aux revendications ; il ne détermine pas seul la
            conclusion.
          </small>
        </label>
      </div>

      <div className="form-section">
        <p className="eyebrow">2 · Revendications &amp; contexte d'usage</p>

        <label className="field">
          <span>Revendications principales (site web, notice, magasins d'applications) *</span>
          <textarea
            className="textarea"
            name="claims"
            rows={4}
            value={values.claims}
            onChange={(event) => update("claims", event.target.value)}
            minLength={10}
            maxLength={4_000}
            placeholder="Reprenez les formulations du site web, de la notice ou des magasins d'applications. Une revendication par ligne facilite la lecture."
            required
          />
        </label>

        <label className="field">
          <span>Cible et contexte d'usage *</span>
          <input
            className="input"
            name="context"
            value={values.context}
            onChange={(event) => update("context", event.target.value)}
            maxLength={600}
            placeholder="Ex. patients chroniques à domicile, grand public au poignet, professionnels au comptoir"
            required
          />
        </label>

        <fieldset className="checks">
          <legend>Présence d'un professionnel de santé dans la boucle d'action ? *</legend>
          <label className="check">
            <input
              type="radio"
              name="healthProfessional"
              value="yes"
              checked={values.healthProfessional === "yes"}
              onChange={() => selectHealthProfessional("yes")}
              required
            />
            <span>
              <strong>Oui</strong>
              <small>Le professionnel de santé valide ou prend la décision finale.</small>
            </span>
          </label>
          <label className="check">
            <input
              type="radio"
              name="healthProfessional"
              value="no"
              checked={values.healthProfessional === "no"}
              onChange={() => selectHealthProfessional("no")}
              required
            />
            <span>
              <strong>Non</strong>
              <small>Le patient ou l'utilisateur applique directement la sortie du logiciel.</small>
            </span>
          </label>
        </fieldset>
      </div>

      <div className="form-section">
        <p className="eyebrow">3 · Caractéristiques techniques du traitement des données</p>

        <fieldset className="checks">
          <legend>Nature du traitement logiciel *</legend>
          {MANUAL_NATURES.map((nature) => (
            <label className="check" key={nature}>
              <input
                type="checkbox"
                name="nature"
                value={nature}
                checked={values.natures.includes(nature)}
                onChange={() => toggleNature(nature)}
              />
              <span>
                <strong>{MANUAL_NATURE_LABELS[nature]}</strong>
                <small>{NATURE_DESCRIPTIONS[nature]}</small>
              </span>
            </label>
          ))}
        </fieldset>
        <p className="muted tiny">Cochez une ou plusieurs cases.</p>

        <fieldset className="checks">
          <legend>Interaction avec un dispositif médical matériel *</legend>
          {MANUAL_INTERACTIONS.map((interaction) => (
            <label className="check" key={interaction}>
              <input
                type="radio"
                name="interaction"
                value={interaction}
                checked={values.interaction === interaction}
                onChange={() => update("interaction", interaction)}
                required
              />
              <span>
                <strong>{MANUAL_INTERACTION_LABELS[interaction]}</strong>
              </span>
            </label>
          ))}
        </fieldset>
      </div>

      <div className="form-section">
        <p className="eyebrow">4 · Risque clinique &amp; impact d'une erreur</p>

        <label className="field">
          <span>Impact potentiel sur le patient en cas d'information erronée *</span>
          <select
            className="select"
            name="harm"
            value={values.harm}
            onChange={(event) => update("harm", event.target.value as ManualClinicalHarm)}
            required
          >
            <option value="" disabled>
              Sélectionner l'impact potentiel…
            </option>
            {MANUAL_HARM_LEVELS.map((level) => (
              <option key={level} value={level}>
                {HARM_OPTIONS.find((option) => option.value === level)?.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="analysis-form-foot">
        <p className="muted tiny">
          L'évaluation ouvre un dossier modifiable. Aucune donnée réelle de patient ne doit être saisie.
        </p>
        <SubmitButton
          label="Lancer l'évaluation réglementaire"
          pendingLabel="Évaluation en cours…"
        />
      </div>
    </form>
  );
}
