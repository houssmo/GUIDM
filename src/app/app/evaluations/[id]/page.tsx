import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addAssessmentModuleAction,
  deduceModuleAnswersAction,
  deleteAssessmentModuleAction,
  deleteAssessmentAction,
  finalizeAssessmentAction,
  proposeModulesAction,
  reopenAssessmentAction,
  saveModuleAnswersAction,
  updateAssessmentModuleAction,
} from "@/app/actions/assessments";
import { requireUser } from "@/lib/auth/session";
import { buildInput, getAssessment, parseSnapshot, parseAnswers } from "@/lib/data";
import { findDuplicates } from "@/lib/generation/names";
import {
  ACTION_LABELS,
  HARM_LABELS,
  PURPOSE_LABELS,
  ROLE_LABELS,
  SIGNIFICANCE_LABELS,
  assess,
} from "@/lib/engine";
import {
  ACTION_OPTIONS,
  CLASS_OPTIONS,
  CONSISTENCY_LABELS,
  HARM_OPTIONS,
  PURPOSE_OPTIONS,
  ROLE_OPTIONS,
  SIGNIFICANCE_OPTIONS,
  VERDICT_LABELS,
  formatDateTime,
} from "@/lib/format";
import {
  ClassBadge,
  ClassificationBadge,
  Disclaimer,
  Notice,
  SourceChips,
  SourceList,
  StatusBadge,
  VerdictBadge,
} from "@/components/ui";

const CATEGORY_LABELS: Record<string, string> = {
  conformite: "Conformité",
  documentation: "Documentation",
  qualite: "Qualité",
  post_marche: "Après commercialisation",
  enregistrement: "Enregistrement",
};

export default async function AssessmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erreur?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const messages = await searchParams;
  const detail = await getAssessment(user.orgId, id);
  if (!detail) notFound();

  const { assessment, product, modules, claims, answers, analysis } = detail;
  const liveInput = buildInput(product, modules, claims, answers);
  const liveResult = assess(liveInput);
  const snapshot = parseSnapshot(assessment.snapshot);
  const finalized = assessment.status === "finalized";
  const shownResult = finalized && snapshot ? snapshot.result : liveResult;
  const shownInput = finalized && snapshot ? snapshot.input : liveInput;
  const shownAnswers = finalized && snapshot
    ? Object.fromEntries(snapshot.input.modules.map((m) => [m.id, m.answers]))
    : answers;
  const unanswered = modules.filter((m) => !shownAnswers[m.id]).length;

  const verdictLabel = VERDICT_LABELS[shownResult.verdict] ?? shownResult.verdict;
  const interfaces = modules
    .map((m) => ({ name: m.name, text: shownAnswers[m.id]?.interfaces ?? "" }))
    .filter((m) => m.text.trim().length > 0);

  return (
    <div className="dossier-page">
      <Link className="back-link" href="/app/evaluations">
        ← Dossiers
      </Link>

      <header className="dossier-head">
        <div>
          <p className="eyebrow">Dossier {assessment.reference}</p>
          <h1>
            {product.name} <span className="muted">· v{product.version || "—"}</span>
          </h1>
          <div className="meta-row">
            <StatusBadge status={assessment.status} />
            <ClassificationBadge
              value={shownResult.classification.deviceClass}
              undetermined={shownResult.verdict === "undetermined"}
            />
            <span className="muted">Modifié le {formatDateTime(assessment.updated_at)}</span>
            {assessment.finalized_at ? (
              <span className="muted">Finalisé le {formatDateTime(assessment.finalized_at)}</span>
            ) : null}
          </div>
        </div>
        <div className="dossier-head-actions">
          {finalized ? (
            <>
              <Link className="btn btn-primary" href={`/app/evaluations/${assessment.id}/rapport`}>
                Voir le rapport
              </Link>
              <form action={reopenAssessmentAction}>
                <input type="hidden" name="assessmentId" value={assessment.id} />
                <button className="btn btn-ghost" type="submit">
                  Rouvrir
                </button>
              </form>
            </>
          ) : (
            <form action={finalizeAssessmentAction}>
              <input type="hidden" name="assessmentId" value={assessment.id} />
              <button className="btn btn-primary" type="submit">
                Finaliser le dossier
              </button>
            </form>
          )}
        </div>
      </header>

      {messages.ok ? <Notice tone="success">{messages.ok}</Notice> : null}
      {messages.erreur ? <Notice tone="error">{messages.erreur}</Notice> : null}

      {finalized ? (
        <Notice tone="info">
          Ce dossier est finalisé : les réponses affichées sont celles du rapport. Rouvrez-le pour
          modifier une réponse ; le rapport finalisé reste consultable jusqu'à la prochaine
          finalisation.
        </Notice>
      ) : null}
      {!finalized && unanswered > 0 ? (
        <Notice tone="warning">
          {unanswered} module{unanswered > 1 ? "s" : ""} sans questionnaire renseigné. Le résultat
          affiché est provisoire.
        </Notice>
      ) : null}

      {analysis ? (
        <section className="panel analysis-summary" id="analyse">
          <div className="panel-head">
            <div>
              <p className="eyebrow">Analyse automatique</p>
              <h2>Lecture de la fiche</h2>
            </div>
            <span className={`tag ${analysis.mode === "ai" ? "tag-medical" : "tag-neutral"}`}>
              {analysis.mode === "ai" ? "IA" : "Déterministe"}
            </span>
          </div>
          <p className="muted analysis-intro">
            {analysis.mode === "ai"
              ? `Extraction assistée par ${analysis.provider === "anthropic" ? "Anthropic" : "un modèle compatible OpenAI"} (${analysis.model}), puis qualification par le moteur de règles GUIDM.`
              : "Lecture structurée de la fiche, sans appel à un modèle. Les faits proposés restent à vérifier."}
          </p>
          {analysis.warning ? <Notice tone="warning">{analysis.warning}</Notice> : null}
          {analysis.questions.length > 0 ? (
            <div className="analysis-questions">
              <p className="eyebrow">À vérifier dans la fiche</p>
              <ul>
                {analysis.questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {analysis.notes.length > 0 ? (
            <details className="fold">
              <summary>
                Notes d'analyse <span className="count">{analysis.notes.length}</span>
              </summary>
              <ul className="analysis-notes">
                {analysis.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </details>
          ) : null}
          <details className="fold">
            <summary>Fiche source</summary>
            <pre className="analysis-source">{analysis.source_text}</pre>
          </details>
        </section>
      ) : null}

      <nav className="anchor-nav" aria-label="Sections du dossier">
        {analysis ? <a href="#analyse">Analyse</a> : null}
        <a href="#cadrage">Cadrage</a>
        <a href="#modules">Modules</a>
        <a href="#synthese">Synthèse</a>
        <a href="#consequences">Conséquences</a>
        <a href="#zones">Zones grises</a>
        <a href="#sources">Sources</a>
      </nav>

      <div className="work-grid">
        <div className="work-main">
          <section className="panel" id="cadrage">
            <div className="panel-head">
              <div>
                <p className="eyebrow">1 · Cadrage</p>
                <h2>Destination du produit</h2>
              </div>
              <Link className="link-arrow" href={`/app/produits/${product.id}`}>
                Modifier la fiche →
              </Link>
            </div>
            <p className="framing-purpose">{product.intended_purpose || "Destination non renseignée."}</p>
            <dl className="definition-grid">
              <div>
                <dt>Fabricant</dt>
                <dd>{product.manufacturer || "—"}</dd>
              </div>
              <div>
                <dt>Version</dt>
                <dd>{product.version || "—"}</dd>
              </div>
              <div>
                <dt>Revendications</dt>
                <dd>{CONSISTENCY_LABELS[product.claims_consistency] ?? "Non vérifiées"}</dd>
              </div>
              <div>
                <dt>Nature</dt>
                <dd>
                  {product.is_ivd === 1
                    ? "Diagnostic in vitro"
                    : product.measuring_function === 1
                      ? "Dispositif avec fonction de mesure"
                      : "Logiciel de santé"}
                </dd>
              </div>
            </dl>
            {claims.length > 0 ? (
              <details className="fold">
                <summary>
                  Revendications examinées <span className="count">{claims.length}</span>
                </summary>
                <ul className="claim-list">
                  {claims.map((claim) => (
                    <li key={claim.id}>
                      <span className={`tag ${claim.medical_claim ? "tag-medical" : "tag-neutral"}`}>
                        {claim.medical_claim ? "Médicale" : "Non médicale"}
                      </span>
                      <span className="claim-source">
                        {claim.source_type} · {claim.source_ref || "sans référence"}
                      </span>
                      <p>« {claim.text} »</p>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </section>

          <section id="modules" className="section-block">
            <div className="section-heading">
              <div>
                <p className="eyebrow">2 · Qualification</p>
                <h2>Modules du produit</h2>
                <p className="section-lede">
                  Chaque module est qualifié pour lui-même. La destination, l'action sur les données
                  et le rôle dans l'architecture déterminent la conclusion.
                </p>
              </div>
              <span className="muted">
                {modules.length} module{modules.length > 1 ? "s" : ""}
              </span>
            </div>

            {!finalized && modules.length > 0 ? (
              <form action={deduceModuleAnswersAction} className="deduction-form">
                <input type="hidden" name="assessmentId" value={assessment.id} />
                <div>
                  <p className="deduction-title">Déduire les réponses des modules</p>
                  <p className="muted">
                    À partir de la destination du produit et de la description de chaque module,
                    GUIDM propose les réponses et l'extrait qui les justifie. Le moteur reste seul
                    juge de la qualification et de la classe.
                  </p>
                </div>
                <button className="btn btn-ghost" type="submit">
                  Déduire les réponses manquantes
                </button>
              </form>
            ) : null}

            {(() => {
              const pairs = findDuplicates(modules.map((module) => module.name));
              if (pairs.length === 0) return null;
              return (
                <Notice tone="warning">
                  <strong>Modules en double.</strong>{" "}
                  {pairs.map(([a, b]) => `« ${a} » et « ${b} »`).join(" ; ")} décrivent la même
                  fonction. Supprimez le doublon : il fausse le périmètre et la complétude.
                </Notice>
              );
            })()}

            {modules.length === 0 ? (
              <div className="panel empty">
                <p className="empty-title">Aucun module à qualifier.</p>
                <p className="empty-body">
                  Laissez GUIDM découper le produit et qualifier chaque module, ou ajoutez une
                  brique fonctionnelle à la main.
                </p>
              </div>
            ) : null}

            {modules.map((module, index) => {
              const outcome = shownResult.modules.find((m) => m.moduleId === module.id);
              const ans = shownAnswers[module.id];
              return (
                <article className="panel module-card" id={`module-${module.id}`} key={module.id}>
                  <header className="module-head">
                    <div className="module-head-text">
                      <p className="module-index">Module {String(index + 1).padStart(2, "0")}</p>
                      <h3>{module.name}</h3>
                      <p className="muted">{module.description || "Description à compléter."}</p>
                    </div>
                    <div className="module-badges">
                      {ans?.deduced ? (
                        <span
                          className="tag tag-neutral"
                          title="Réponses proposées automatiquement : à vérifier avant de finaliser."
                        >
                          Proposé
                        </span>
                      ) : null}
                      {outcome ? <VerdictBadge value={outcome.verdict} /> : null}
                      {outcome?.classification.class ? (
                        <ClassBadge value={outcome.classification.class} />
                      ) : null}
                    </div>
                  </header>

                  {ans?.evidence ? (
                    <blockquote className="evidence-quote">
                      <span className="eyebrow">Extrait de la fiche</span>
                      <p>« {ans.evidence} »</p>
                    </blockquote>
                  ) : null}

                  {ans?.uncertainties?.length ? (
                    <div className="module-uncertainties">
                      <p className="eyebrow">À vérifier</p>
                      <ul>
                        {ans.uncertainties.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <details className="fold fold-edit">
                    <summary>Modifier l'intitulé du module</summary>
                    <form action={updateAssessmentModuleAction} className="form">
                      <input type="hidden" name="assessmentId" value={assessment.id} />
                      <input type="hidden" name="moduleId" value={module.id} />
                      <div className="form-grid">
                        <label className="field">
                          <span>Nom</span>
                          <input className="input" name="name" defaultValue={module.name} required />
                        </label>
                        <label className="field">
                          <span>Description</span>
                          <input className="input" name="description" defaultValue={module.description} />
                        </label>
                      </div>
                      <div className="inline-actions">
                        <button className="btn btn-ghost btn-sm" type="submit">
                          Enregistrer
                        </button>
                      </div>
                    </form>
                    <form action={deleteAssessmentModuleAction}>
                      <input type="hidden" name="assessmentId" value={assessment.id} />
                      <input type="hidden" name="moduleId" value={module.id} />
                      <button className="btn btn-danger-ghost btn-sm" type="submit">
                        Retirer ce module
                      </button>
                    </form>
                  </details>

                  {!ans ? (
                    <Notice tone="warning">
                      Ce module est <strong>à qualifier</strong> : aucune réponse n'a encore été
                      saisie. GUIDM ne conclut pas à son absence de finalité médicale.
                    </Notice>
                  ) : null}

                  <form action={saveModuleAnswersAction} className="form module-form">                      <input type="hidden" name="assessmentId" value={assessment.id} />
                      <input type="hidden" name="moduleId" value={module.id} />
                      <input
                        type="hidden"
                        name="necessaryForMedical"
                        value={ans?.necessaryForMedical ? "true" : "false"}
                      />
                      <input type="hidden" name="evidence" value={ans?.evidence ?? ""} />
                      <input
                        type="hidden"
                        name="uncertainties"
                        value={JSON.stringify(ans?.uncertainties ?? [])}
                      />
                      <fieldset className="module-fieldset" disabled={finalized}>
                      <div className="form-grid">
                        <label className="field">
                          <span>Rôle dans l'architecture</span>
                          <select className="select" name="role" defaultValue={ans?.role ?? "independent"}>
                            {ROLE_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="field">
                          <span>Finalité du module</span>
                          <select className="select" name="purpose" defaultValue={ans?.purpose ?? "none"}>
                            {PURPOSE_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <label className="field">
                        <span>Destination précise du module</span>
                        <textarea
                          className="textarea"
                          name="purposeStatement"
                          rows={2}
                          defaultValue={ans?.purposeStatement ?? ""}
                          placeholder="Ce que ce module apporte au patient ou au professionnel, et comment."
                        />
                      </label>

                      <div className="form-grid-3">
                        <label className="field">
                          <span>Action sur les données</span>
                          <select className="select" name="dataAction" defaultValue={ans?.dataAction ?? "storage"}>
                            {ACTION_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="field">
                          <span>Importance de l'information</span>
                          <select
                            className="select"
                            name="significance"
                            defaultValue={ans?.significance ?? "none"}
                          >
                            {SIGNIFICANCE_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="field">
                          <span>Gravité d'une décision erronée</span>
                          <select className="select" name="harm" defaultValue={ans?.harm ?? "none"}>
                            {HARM_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="form-grid">
                        <label className="field">
                          <span>Classe du dispositif piloté (si rôle = pilotage)</span>
                          <select
                            className="select"
                            name="drivenDeviceClass"
                            defaultValue={ans?.drivenDeviceClass ?? "unknown"}
                          >
                            {CLASS_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                          <small className="muted">
                            Ignorée sauf si le rôle est « Pilote ou influence un dispositif ».
                          </small>
                        </label>
                        <label className="field">
                          <span>Interfaces et dépendances</span>
                          <input
                            className="input"
                            name="interfaces"
                            defaultValue={ans?.interfaces ?? ""}
                            placeholder="PACS, pompe, capteur, dossier patient…"
                          />
                          <small className="muted">
                            Laissez vide si le module n'échange avec aucun système.
                          </small>
                        </label>
                      </div>

                      <fieldset className="checks">
                        <legend>Caractéristiques du module</legend>
                        <label className="check">
                          <input type="checkbox" name="monitors" defaultChecked={ans?.monitors ?? false} />
                          <span>
                            <strong>Surveille un processus physiologique</strong>
                            <small>Mesure ou suit un paramètre dans le temps.</small>
                          </span>
                        </label>
                        <label className="check">
                          <input type="checkbox" name="vital" defaultChecked={ans?.vital ?? false} />
                          <span>
                            <strong>Paramètres vitaux</strong>
                            <small>Respiration, fréquence cardiaque, pression, saturation, température…</small>
                          </span>
                        </label>
                        <label className="check">
                          <input
                            type="checkbox"
                            name="immediateDanger"
                            defaultChecked={ans?.immediateDanger ?? false}
                          />
                          <span>
                            <strong>Danger immédiat</strong>
                            <small>Une variation peut mettre la vie en danger sans délai.</small>
                          </span>
                        </label>
                        <label className="check">
                          <input
                            type="checkbox"
                            name="closedLoop"
                            defaultChecked={ans?.closedLoop ?? false}
                          />
                          <span>
                            <strong>Boucle fermée</strong>
                            <small>Le logiciel ajuste automatiquement un traitement.</small>
                          </span>
                        </label>
                        <label className="check">
                          <input
                            type="checkbox"
                            name="contraception"
                            defaultChecked={ans?.contraception ?? false}
                          />
                          <span>
                            <strong>Contraception</strong>
                            <small>Finalité de contraception ou de prévention des IST.</small>
                          </span>
                        </label>
                        <label className="check">
                          <input
                            type="checkbox"
                            name="aiUsed"
                            defaultChecked={ans?.aiUsed ?? false}
                          />
                          <span>
                            <strong>Intelligence artificielle</strong>
                            <small>Modèle entraîné, apprentissage automatique ou inférence.</small>
                          </span>
                        </label>
                      </fieldset>

                      {!finalized ? (
                        <div className="form-foot">
                          <button className="btn btn-primary" type="submit">
                            Enregistrer le module
                          </button>
                        </div>
                      ) : null}
                    </fieldset>
                  </form>

                  {outcome ? (
                    <div className="module-verdict">
                      <p className="module-verdict-label">Conclusion de qualification</p>
                      <p>{outcome.rationale}</p>
                      <div className="module-verdict-meta">
                        <span>
                          Périmètre :{" "}
                          {outcome.perimeter === "dm"
                            ? "dispositif médical"
                            : outcome.perimeter === "support"
                              ? "nécessaire au dispositif"
                              : outcome.perimeter === "out"
                                ? "hors périmètre"
                                : "à qualifier"}
                        </span>
                        {outcome.classification.branch !== "none" ? (
                          <span>Branche : {outcome.classification.branch}</span>
                        ) : null}
                        <SourceChips ids={outcome.sourceIds} />
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })}

            {!finalized ? (
              <form action={proposeModulesAction} className="panel inline-form inline-form-bordered">
                <input type="hidden" name="assessmentId" value={assessment.id} />
                <div>
                  <p className="eyebrow">Découpage et qualification</p>
                  <p className="muted">
                    GUIDM découpe le produit en modules, propose les réponses du règlement, puis
                    qualifie et classe chaque module avec le moteur.
                  </p>
                </div>
                <button className="btn btn-primary" type="submit">
                  Proposer et qualifier les modules
                </button>
              </form>
            ) : null}

            {!finalized ? (
              <form action={addAssessmentModuleAction} className="panel inline-form inline-form-bordered">
                <input type="hidden" name="assessmentId" value={assessment.id} />
                <div className="form-grid">
                  <label className="field">
                    <span>Ajouter un module</span>
                    <input className="input" name="name" placeholder="Ex. Module de facturation" required />
                  </label>
                  <label className="field">
                    <span>Description</span>
                    <input className="input" name="description" placeholder="Ce que fait ce module." />
                  </label>
                </div>
                <button className="btn btn-ghost" type="submit">
                  Ajouter
                </button>
              </form>
            ) : null}
          </section>

          <section className="panel" id="synthese">
            <div className="panel-head">
              <div>
                <p className="eyebrow">3 · Synthèse</p>
                <h2>Qualification et périmètre</h2>
              </div>
              <ClassificationBadge
                value={shownResult.classification.deviceClass}
                undetermined={shownResult.verdict === "undetermined"}
                large
              />
            </div>

            <table className="table table-compact">
              <thead>
                <tr>
                  <th>Module</th>
                  <th>Qualification</th>
                  <th>Périmètre</th>
                  <th>Classe</th>
                  <th>Fondement</th>
                </tr>
              </thead>
              <tbody>
                {shownResult.modules.map((module) => (
                  <tr key={module.moduleId}>
                    <td className="table-strong">{module.name}</td>
                    <td>
                      <VerdictBadge value={module.verdict} />
                    </td>
                    <td>
                      {module.perimeter === "dm"
                        ? "Dispositif médical"
                        : module.perimeter === "support"
                          ? "Nécessaire au DM"
                          : module.perimeter === "out"
                            ? "Hors périmètre"
                            : "À qualifier"}
                    </td>
                    <td>
                      {module.classification.class ? (
                        <ClassBadge value={module.classification.class} />
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td className="muted">
                      {module.classification.candidates
                        .filter((c) => c.applies)
                        .map((c) => c.rule.split("—")[0].trim())
                        .join(" ; ") || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div
              className={`scope-grid ${
                (shownResult.scope.unqualifiedModules ?? []).length > 0 ? "scope-grid-4" : ""
              }`}
            >
              <div className="scope-col scope-col-dm">
                <p className="scope-title">Dans le périmètre</p>
                {shownResult.scope.medicalModules.length === 0 ? (
                  <p className="scope-empty">Aucun module</p>
                ) : (
                  shownResult.scope.medicalModules.map((name) => (
                    <p className="scope-item" key={name}>
                      {name}
                    </p>
                  ))
                )}
              </div>
              <div className="scope-col scope-col-support">
                <p className="scope-title">Nécessaires au DM</p>
                {shownResult.scope.enablingModules.length === 0 ? (
                  <p className="scope-empty">Aucun module</p>
                ) : (
                  shownResult.scope.enablingModules.map((name) => (
                    <p className="scope-item" key={name}>
                      {name}
                    </p>
                  ))
                )}
              </div>
              <div className="scope-col scope-col-out">
                <p className="scope-title">Hors périmètre</p>
                {(shownResult.scope.outModules ?? []).length === 0 ? (
                  <p className="scope-empty">Aucun module</p>
                ) : (
                  shownResult.scope.outModules.map((name) => (
                    <p className="scope-item" key={name}>
                      {name}
                    </p>
                  ))
                )}
              </div>
              {(shownResult.scope.unqualifiedModules ?? []).length > 0 ? (
                <div className="scope-col scope-col-unqualified">
                  <p className="scope-title">À qualifier</p>
                  {shownResult.scope.unqualifiedModules.map((name) => (
                    <p className="scope-item" key={name}>
                      {name}
                    </p>
                  ))}
                </div>
              ) : null}
            </div>

            {interfaces.length > 0 ? (
              <div className="interfaces">
                <p className="eyebrow">Interfaces et dépendances</p>
                <ul>
                  {interfaces.map((item) => (
                    <li key={item.name}>
                      <strong>{item.name}</strong> — {item.text}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <p className="rationale">{shownResult.classification.rationale}</p>
            <SourceChips ids={shownResult.classification.sourceIds} />
          </section>

          <section className="panel" id="consequences">
            <div className="panel-head">
              <div>
                <p className="eyebrow">4 · Conséquences</p>
                <h2>Procédure et obligations</h2>
              </div>
              <span className={`tag ${shownResult.consequences.route.notifiedBody ? "tag-medical" : "tag-neutral"}`}>
                {shownResult.consequences.route.notifiedBody
                  ? "Organisme notifié requis"
                  : "Sans organisme notifié"}
              </span>
            </div>

            <div className="route-card">
              <div>
                <p className="route-title">{shownResult.consequences.route.title}</p>
                <p className="muted">{shownResult.consequences.route.description}</p>
              </div>
              <div className="route-annexes">
                {shownResult.consequences.route.annexes.map((annex) => (
                  <span className="source-chip" key={annex}>
                    {annex}
                  </span>
                ))}
              </div>
            </div>

            <p className="eyebrow">Obligations du fabricant</p>
            <table className="table table-compact">
              <thead>
                <tr>
                  <th>Obligation</th>
                  <th>Référence</th>
                  <th>Catégorie</th>
                </tr>
              </thead>
              <tbody>
                {shownResult.consequences.obligations.map((obligation) => (
                  <tr key={obligation.id}>
                    <td>
                      <span className="table-strong">{obligation.title}</span>
                      <span className="table-sub">{obligation.description}</span>
                    </td>
                    <td className="muted">{obligation.reference}</td>
                    <td>
                      <span className="tag tag-neutral">{CATEGORY_LABELS[obligation.category]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="milestones">
              <p className="eyebrow">Jalons</p>
              <ol>
                {shownResult.consequences.milestones.map((milestone) => (
                  <li key={milestone}>{milestone}</li>
                ))}
              </ol>
            </div>
          </section>

          <section className="panel" id="zones">
            <div className="panel-head">
              <div>
                <p className="eyebrow">5 · Points de vigilance</p>
                <h2>Zones grises</h2>
              </div>
              <span className="count">{shownResult.greyZones.length}</span>
            </div>
            {shownResult.greyZones.length === 0 ? (
              <p className="muted">
                Aucune zone grise détectée au vu des réponses. Cela ne garantit pas l'absence de
                débat avec un organisme notifié.
              </p>
            ) : (
              <div className="grey-list">
                {shownResult.greyZones.map((zone) => (
                  <article className="grey-card" key={zone.id}>
                    <h3>{zone.title}</h3>
                    <p className="grey-trigger">{zone.trigger}</p>
                    <div className="grey-readings">
                      {zone.readings.map((reading) => (
                        <div key={reading.label}>
                          <p className="grey-reading-label">{reading.label}</p>
                          <p>{reading.text}</p>
                          <SourceChips ids={reading.sourceIds} />
                        </div>
                      ))}
                    </div>
                    <p className="grey-reco">
                      <strong>Recommandation.</strong> {zone.recommendation}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="panel" id="sources">
            <div className="panel-head">
              <div>
                <p className="eyebrow">6 · Traçabilité</p>
                <h2>Sources citées</h2>
              </div>
              <span className="count">{new Set(shownResult.sourceIds).size}</span>
            </div>
            <SourceList ids={shownResult.sourceIds} />
          </section>
        </div>

        <aside className="work-aside">
          <div className="result-card">
            <p className="eyebrow eyebrow-light">Résultat {finalized ? "finalisé" : "en direct"}</p>
            <ClassificationBadge
              value={shownResult.classification.deviceClass}
              undetermined={shownResult.verdict === "undetermined"}
              large
            />
            <p className="result-verdict">{verdictLabel}</p>
            <p className="result-summary">{shownResult.summary}</p>

            <dl className="result-stats">
              <div>
                <dt>Dans le périmètre</dt>
                <dd>{shownResult.scope.medicalModules.length}</dd>
              </div>
              <div>
                <dt>Nécessaires</dt>
                <dd>{shownResult.scope.enablingModules.length}</dd>
              </div>
              <div>
                <dt>Hors périmètre</dt>
                <dd>{shownResult.scope.outModules.length}</dd>
              </div>
              <div>
                <dt>Zones grises</dt>
                <dd>{shownResult.greyZones.length}</dd>
              </div>
            </dl>

            <div className="completeness">
              <div className="completeness-head">
                <span>Complétude</span>
                <span>{shownResult.completeness.score} %</span>
              </div>
              <div className="completeness-bar">
                <span style={{ width: `${shownResult.completeness.score}%` }} />
              </div>
            </div>
            {shownResult.completeness.missing.length > 0 ? (
              <ul className="missing-list">
                {shownResult.completeness.missing.slice(0, 4).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}

            <div className="result-actions">
              {finalized ? (
                <Link className="btn btn-light btn-block" href={`/app/evaluations/${assessment.id}/rapport`}>
                  Ouvrir le rapport
                </Link>
              ) : (
                <form action={finalizeAssessmentAction}>
                  <input type="hidden" name="assessmentId" value={assessment.id} />
                  <button className="btn btn-light btn-block" type="submit">
                    Finaliser et générer le rapport
                  </button>
                </form>
              )}
            </div>

            <Disclaimer compact />
          </div>

          <div className="panel panel-tight">
            <p className="eyebrow">Journal du dossier</p>
            <dl className="meta-list">
              <div>
                <dt>Référence</dt>
                <dd>{assessment.reference}</dd>
              </div>
              <div>
                <dt>Créé le</dt>
                <dd>{formatDateTime(assessment.created_at)}</dd>
              </div>
              <div>
                <dt>Dernière modification</dt>
                <dd>{formatDateTime(assessment.updated_at)}</dd>
              </div>
              <div>
                <dt>Modules</dt>
                <dd>{modules.length}</dd>
              </div>
            </dl>
            <form action={deleteAssessmentAction} className="danger-inline">
              <input type="hidden" name="assessmentId" value={assessment.id} />
              <button className="btn btn-danger-ghost btn-sm" type="submit">
                Supprimer ce dossier
              </button>
            </form>
          </div>
        </aside>
      </div>

      <p className="report-hint">
        Le rapport imprimable reprend l'ensemble des réponses, le raisonnement et les sources.{" "}
        <Link className="link-arrow" href={`/app/evaluations/${assessment.id}/rapport`}>
          Consulter le rapport →
        </Link>
      </p>
    </div>
  );
}
