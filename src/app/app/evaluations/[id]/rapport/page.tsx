import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { buildInput, getAssessment, parseSnapshot } from "@/lib/data";
import {
  ACTION_LABELS,
  HARM_LABELS,
  PURPOSE_LABELS,
  ROLE_LABELS,
  SIGNIFICANCE_LABELS,
  assess,
} from "@/lib/engine";
import type { ModuleAnswers } from "@/lib/engine";
import { CONSISTENCY_LABELS, SOURCE_TYPE_LABELS, VERDICT_LABELS, formatDateTime } from "@/lib/format";
import {
  ClassificationBadge,
  Disclaimer,
  SourceList,
  StatusBadge,
  VerdictBadge,
} from "@/components/ui";
import { PrintButton } from "@/components/print-button";

function answerValue(answers: ModuleAnswers, key: keyof ModuleAnswers): string {
  const value = answers[key];
  if (typeof value === "boolean") return value ? "Oui" : "Non";
  if (value === "unknown") return "Non renseignée";
  return String(value || "—");
}

const BRANCH_LABELS: Record<string, string> = {
  "3.3": "Règle 3.3",
  "11a": "Règle 11 a)",
  "11b": "Règle 11 b)",
  "11c": "Règle 11 c)",
  "22": "Règle 22",
  "15": "Règle 15",
  none: "—",
};

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const detail = await getAssessment(user.orgId, id);
  if (!detail) notFound();

  const { assessment, product, modules, claims, answers, analysis } = detail;
  const snapshot = parseSnapshot(assessment.snapshot);
  const finalized = assessment.status === "finalized";
  const input = snapshot?.input ?? buildInput(product, modules, claims, answers);
  const result = snapshot?.result ?? assess(input);
  const generatedAt = snapshot?.generatedAt ?? assessment.updated_at;
  const verdictLabel = VERDICT_LABELS[result.verdict] ?? result.verdict;

  return (
    <div className="report-page">
      <div className="report-toolbar no-print">
        <Link className="back-link" href={`/app/evaluations/${assessment.id}`}>
          ← Retour au dossier
        </Link>
        <div className="report-toolbar-actions">
          {finalized ? null : <span className="tag tag-neutral">Aperçu — dossier non finalisé</span>}
          <PrintButton />
        </div>
      </div>

      <article className="report-sheet">
        <header className="report-head">
          <div className="report-brand">
            <span className="brand-mark">G</span>
            <div>
              <p className="report-brand-name">GUIDM</p>
              <p className="report-brand-sub">Guide du dispositif médical</p>
            </div>
          </div>
          <div className="report-head-meta">
            <p className="eyebrow">Rapport de qualification</p>
            <p className="report-ref">{assessment.reference}</p>
            <p className="muted">Établi le {formatDateTime(generatedAt)}</p>
            <p className="muted">Par {user.name}</p>
          </div>
        </header>

        <div className="report-title">
          <div>
            <p className="eyebrow">Produit</p>
            <h1>{product.name}</h1>
            <p className="report-subtitle">
              {product.manufacturer || "Fabricant non renseigné"} · version {product.version || "—"}
            </p>
          </div>
          <div className="report-verdict">
            <ClassificationBadge
              value={result.classification.deviceClass}
              undetermined={result.verdict === "undetermined"}
              large
            />
            <p>{verdictLabel}</p>
            <StatusBadge status={assessment.status} />
          </div>
        </div>

        <section className="report-section">
          <h2>1. Identification et destination</h2>
          <table className="report-table">
            <tbody>
              <tr>
                <th>Produit</th>
                <td>{product.name}</td>
                <th>Version</th>
                <td>{product.version || "—"}</td>
              </tr>
              <tr>
                <th>Fabricant</th>
                <td>{product.manufacturer || "—"}</td>
                <th>Référence du dossier</th>
                <td>{assessment.reference}</td>
              </tr>
              <tr>
                <th>Nature</th>
                <td>{product.is_ivd === 1 ? "Diagnostic in vitro" : "Logiciel de santé"}</td>
                <th>Cohérence des revendications</th>
                <td>{CONSISTENCY_LABELS[product.claims_consistency] ?? "Non vérifiées"}</td>
              </tr>
            </tbody>
          </table>
          <p className="report-purpose">{input.product.intendedPurpose || "Destination non renseignée."}</p>
          <p className="report-summary">{result.summary}</p>
        </section>

        <section className="report-section">
          <h2>2. Revendications examinées</h2>
          {input.product.claims.length === 0 ? (
            <p className="muted">Aucune revendication documentée.</p>
          ) : (
            <table className="report-table report-table-claims">
              <thead>
                <tr>
                  <th>Support</th>
                  <th>Référence</th>
                  <th>Formulation</th>
                  <th>Nature</th>
                </tr>
              </thead>
              <tbody>
                {input.product.claims.map((claim) => (
                  <tr key={claim.id}>
                    <td>{SOURCE_TYPE_LABELS[claim.sourceType] ?? claim.sourceType}</td>
                    <td>{claim.sourceRef || "—"}</td>
                    <td>« {claim.text} »</td>
                    <td>{claim.medicalClaim ? "Médicale" : "Non médicale"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {result.claims.findings.length > 0 ? (
            <ul className="report-findings">
              {result.claims.findings.map((finding) => (
                <li key={finding}>{finding}</li>
              ))}
            </ul>
          ) : null}
        </section>

        <section className="report-section">
          <h2>3. Qualification module par module</h2>
          {input.modules.map((module, index) => {
            const outcome = result.modules.find((m) => m.moduleId === module.id);
            return (
              <div className="report-module" key={module.id}>
                <div className="report-module-head">
                  <h3>
                    {String(index + 1).padStart(2, "0")} · {module.name}
                  </h3>
                  {outcome ? <VerdictBadge value={outcome.verdict} /> : null}
                </div>
                <p className="report-module-purpose">{module.description || "Description non renseignée."}</p>
                {module.answers.answered === false ? (
                  <p className="report-note">
                    <strong>Module à qualifier.</strong> Aucune réponse n'a encore été saisie : GUIDM
                    ne conclut ni à une finalité médicale, ni à une absence de finalité médicale.
                  </p>
                ) : null}
                {module.answers.evidence ? (
                  <p className="report-evidence">
                    <strong>Extrait de la fiche.</strong> « {module.answers.evidence} »
                  </p>
                ) : null}
                {module.answers.answered === false ? null : (
                <table className="report-table report-table-answers">
                  <tbody>
                    <tr>
                      <th>Rôle</th>
                      <td>{ROLE_LABELS[module.answers.role]}</td>
                      <th>Finalité</th>
                      <td>{PURPOSE_LABELS[module.answers.purpose]}</td>
                    </tr>
                    <tr>
                      <th>Destination du module</th>
                      <td colSpan={3}>{module.answers.purposeStatement || "—"}</td>
                    </tr>
                    <tr>
                      <th>Action sur les données</th>
                      <td>{ACTION_LABELS[module.answers.dataAction]}</td>
                      <th>Importance</th>
                      <td>{SIGNIFICANCE_LABELS[module.answers.significance]}</td>
                    </tr>
                    <tr>
                      <th>Gravité possible</th>
                      <td>{HARM_LABELS[module.answers.harm]}</td>
                      <th>Classe pilotée</th>
                      <td>{module.answers.drivenDeviceClass === "unknown" ? "Non renseignée" : module.answers.drivenDeviceClass}</td>
                    </tr>
                    <tr>
                      <th>Surveillance</th>
                      <td>{answerValue(module.answers, "monitors")}</td>
                      <th>Paramètres vitaux</th>
                      <td>{answerValue(module.answers, "vital")}</td>
                    </tr>
                    <tr>
                      <th>Danger immédiat</th>
                      <td>{answerValue(module.answers, "immediateDanger")}</td>
                      <th>Boucle fermée</th>
                      <td>{answerValue(module.answers, "closedLoop")}</td>
                    </tr>
                    <tr>
                      <th>Intelligence artificielle</th>
                      <td>{answerValue(module.answers, "aiUsed")}</td>
                      <th>Interfaces</th>
                      <td>{module.answers.interfaces || "—"}</td>
                    </tr>
                  </tbody>
                </table>
                )}
                {outcome ? (
                  <>
                    <p className="report-rationale">{outcome.rationale}</p>
                    <table className="report-table report-table-compact">
                      <tbody>
                        <tr>
                          <th>Qualification</th>
                          <td>
                            <VerdictBadge value={outcome.verdict} />
                          </td>
                          <th>Périmètre</th>
                          <td>
                            {outcome.perimeter === "dm"
                              ? "Dispositif médical"
                              : outcome.perimeter === "support"
                                ? "Nécessaire au dispositif"
                                : outcome.perimeter === "out"
                                  ? "Hors périmètre"
                                  : "À qualifier"}
                          </td>
                        </tr>
                        <tr>
                          <th>Classe retenue</th>
                          <td>{outcome.classification.class ?? "Sans objet"}</td>
                          <th>Branche</th>
                          <td>{BRANCH_LABELS[outcome.classification.branch] ?? outcome.classification.branch}</td>
                        </tr>
                      </tbody>
                    </table>
                    {outcome.classification.candidates.filter((c) => c.applies).length > 0 ? (
                      <ul className="report-candidates">
                        {outcome.classification.candidates
                          .filter((c) => c.applies)
                          .map((candidate) => (
                            <li key={candidate.rule}>
                              <strong>
                                {candidate.rule} — classe {candidate.class}.
                              </strong>{" "}
                              {candidate.reason}
                            </li>
                          ))}
                      </ul>
                    ) : null}
                    {outcome.classification.notes.length > 0 ? (
                      <ul className="report-notes">
                        {outcome.classification.notes.map((note) => (
                          <li key={note}>{note}</li>
                        ))}
                      </ul>
                    ) : null}
                  </>
                ) : null}
              </div>
            );
          })}
        </section>

        <section className="report-section">
          <h2>4. Périmètre du dispositif médical</h2>
          <div className="report-scope">
            <div>
              <h3>Dans le périmètre</h3>
              <ul>
                {result.scope.medicalModules.length === 0 ? <li>Aucun module</li> : null}
                {result.scope.medicalModules.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3>Nécessaires au fonctionnement</h3>
              <ul>
                {result.scope.enablingModules.length === 0 ? <li>Aucun module</li> : null}
                {result.scope.enablingModules.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3>Hors périmètre</h3>
              <ul>
                {result.scope.outModules.length === 0 ? <li>Aucun module</li> : null}
                {result.scope.outModules.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </div>
          </div>
          {(result.scope.unqualifiedModules ?? []).length > 0 ? (
            <p className="report-note">
              <strong>À qualifier.</strong> {(result.scope.unqualifiedModules ?? []).join(", ")} —
              questionnaire non renseigné : ces modules ne sont ni dans le périmètre, ni hors périmètre.
            </p>
          ) : null}
          <p className="report-note">
            Les fonctionnalités non médicales nécessaires au fonctionnement du dispositif ne sont pas
            certifiées séparément : elles sont décrites et évaluées avec lui (MDCG 2019-11, section 7).
          </p>
        </section>

        <section className="report-section">
          <h2>5. Classification</h2>
          <p className="report-class">
            Classe retenue : <strong>{result.classification.deviceClass ?? "non déterminée"}</strong>
          </p>
          <p className="report-rationale">{result.classification.rationale}</p>
          {result.classification.modules.filter((m) => m.classification.grid).length > 0 ? (
            <table className="report-table report-table-compact">
              <thead>
                <tr>
                  <th>Module</th>
                  <th>Importance</th>
                  <th>Situation</th>
                  <th>Grille MDCG</th>
                  <th>Classe retenue</th>
                </tr>
              </thead>
              <tbody>
                {result.classification.modules
                  .filter((m) => m.classification.grid)
                  .map((m) => (
                    <tr key={m.moduleId}>
                      <td>{m.name}</td>
                      <td>{SIGNIFICANCE_LABELS[m.classification.grid!.significance]}</td>
                      <td>{m.classification.grid!.severity.replace("_", " ")}</td>
                      <td>{m.classification.grid!.result}</td>
                      <td>{m.classification.class ?? "—"}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          ) : null}
          <p className="report-note">
            La règle d'application 3.5 impose la règle la plus stricte lorsque plusieurs règles
            s'appliquent. Les écarts entre lecture littérale et grille indicative sont signalés dans
            les zones grises.
          </p>
        </section>

        <section className="report-section">
          <h2>6. Conséquences réglementaires</h2>
          <p>
            <strong>{result.consequences.route.title}.</strong> {result.consequences.route.description}
          </p>
          <p className="report-note">
            Voies possibles : {result.consequences.route.annexes.join(", ") || "à déterminer"}.
          </p>
          <table className="report-table report-table-obligations">
            <thead>
              <tr>
                <th>Obligation</th>
                <th>Référence</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {result.consequences.obligations.map((obligation) => (
                <tr key={obligation.id}>
                  <td>{obligation.title}</td>
                  <td>{obligation.reference}</td>
                  <td>{obligation.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3 className="report-subhead">Jalons</h3>
          <ol className="report-milestones">
            {result.consequences.milestones.map((milestone) => (
              <li key={milestone}>{milestone}</li>
            ))}
          </ol>
        </section>

        <section className="report-section">
          <h2>7. Zones grises et lectures possibles</h2>
          {result.greyZones.length === 0 ? (
            <p className="muted">Aucune zone grise identifiée au vu des réponses.</p>
          ) : (
            result.greyZones.map((zone) => (
              <div className="report-grey" key={zone.id}>
                <h3>{zone.title}</h3>
                <p>{zone.trigger}</p>
                {zone.readings.map((reading) => (
                  <p key={reading.label}>
                    <strong>{reading.label}.</strong> {reading.text}
                  </p>
                ))}
                <p>
                  <strong>Recommandation.</strong> {zone.recommendation}
                </p>
              </div>
            ))
          )}
        </section>

        <section className="report-section">
          <h2>8. Sources</h2>
          <SourceList ids={result.sourceIds} />
        </section>

        <section className="report-section report-signature">
          <h2>9. Validation et limites</h2>
          {analysis?.questions.length ? (
            <div className="report-questions">
              <h3>Points à vérifier</h3>
              <ul>
                {analysis.questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="report-note">
            <strong>Mode d'analyse.</strong>{" "}
            {analysis
              ? analysis.mode === "ai"
                ? `Extraction assistée par IA (${analysis.model}), puis qualification par le moteur de règles GUIDM.`
                : "Lecture déterministe de la fiche, puis qualification par le moteur de règles GUIDM."
              : "Saisie manuelle des réponses dans GUIDM."}
          </p>
          <p>
            Ce rapport restitue l'analyse conduite dans GUIDM à partir des réponses saisies. Il ne
            constitue ni une décision réglementaire, ni un avis juridique. La qualification et la
            classification relèvent de la responsabilité du fabricant et sont soumises à l'appréciation
            de l'organisme notifié et des autorités compétentes.
          </p>
          <Disclaimer />
          <div className="signature-grid">
            <div>
              <p className="signature-label">Rédacteur</p>
              <p className="signature-line">{user.name}</p>
              <p className="muted">{user.email}</p>
            </div>
            <div>
              <p className="signature-label">Date du passage</p>
              <p className="signature-line">{formatDateTime(generatedAt)}</p>
            </div>
            <div>
              <p className="signature-label">Visa qualité</p>
              <p className="signature-line">______________________</p>
            </div>
          </div>
        </section>

        <footer className="report-footer">
          <span>GUIDM · {assessment.reference}</span>
          <span>Outil pédagogique, sans valeur réglementaire</span>
          <span>Page 1</span>
        </footer>
      </article>
    </div>
  );
}
