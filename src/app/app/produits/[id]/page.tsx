import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addClaimAction,
  addModuleAction,
  deleteClaimAction,
  deleteModuleAction,
  deleteProductAction,
  startAssessmentAction,
  updateClaimAction,
  updateModuleAction,
  updateProductAction,
} from "@/app/actions/products";
import { proposeModulesAction } from "@/app/actions/assessments";
import { requireUser } from "@/lib/auth/session";
import { getProduct } from "@/lib/data";
import { formatDate, SOURCE_TYPE_LABELS } from "@/lib/format";
import { ClassBadge, Notice, PageHead, StatusBadge } from "@/components/ui";

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erreur?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const messages = await searchParams;
  const product = await getProduct(user.orgId, id);
  if (!product) notFound();

  const latest = product.assessments[0];

  return (
    <div>
      <Link className="back-link" href="/app/produits">
        ← Produits
      </Link>
      <PageHead
        eyebrow="Fiche produit"
        title={product.name}
        description={`${product.manufacturer || "Fabricant non renseigné"} · version ${product.version || "—"}`}
        actions={
          <form action={startAssessmentAction}>
            <input type="hidden" name="productId" value={product.id} />
            <button className="btn btn-primary" type="submit">
              Nouveau dossier
            </button>
          </form>
        }
      />

      {messages.ok ? <Notice tone="success">{messages.ok}</Notice> : null}
      {messages.erreur ? <Notice tone="error">{messages.erreur}</Notice> : null}

      <div className="summary-strip">
        <div>
          <p className="eyebrow">Dernière classe</p>
          <ClassBadge value={latest?.device_class ?? null} large />
        </div>
        <div>
          <p className="eyebrow">Modules</p>
          <p className="strip-value">{product.modules.length}</p>
        </div>
        <div>
          <p className="eyebrow">Revendications</p>
          <p className="strip-value">{product.claims.length}</p>
        </div>
        <div>
          <p className="eyebrow">Dossiers</p>
          <p className="strip-value">{product.assessments.length}</p>
        </div>
        <div>
          <p className="eyebrow">Dernière activité</p>
          <p className="strip-value strip-value-sm">{formatDate(product.updated_at)}</p>
        </div>
      </div>

      <div className="two-col">
        <section className="panel">
          <div className="panel-head">
            <div>
              <p className="eyebrow">Cadrage</p>
              <h2>Destination et statut</h2>
            </div>
          </div>
          <form action={updateProductAction} className="form">
            <input type="hidden" name="productId" value={product.id} />
            <div className="form-grid">
              <label className="field">
                <span>Nom du produit</span>
                <input className="input" name="name" defaultValue={product.name} required />
              </label>
              <label className="field">
                <span>Fabricant</span>
                <input className="input" name="manufacturer" defaultValue={product.manufacturer} />
              </label>
              <label className="field">
                <span>Version</span>
                <input className="input" name="version" defaultValue={product.version} />
              </label>
              <label className="field">
                <span>Cohérence des revendications</span>
                <select className="select" name="claimsConsistency" defaultValue={product.claims_consistency}>
                  <option value="unknown">Non vérifiées</option>
                  <option value="consistent">Cohérentes</option>
                  <option value="partial">Partiellement cohérentes</option>
                  <option value="inconsistent">Incohérentes</option>
                </select>
              </label>
            </div>
            <label className="field">
              <span>Destination revendiquée</span>
              <textarea
                className="textarea"
                name="intendedPurpose"
                rows={3}
                defaultValue={product.intended_purpose}
              />
            </label>
            <label className="field">
              <span>Description</span>
              <textarea
                className="textarea"
                name="description"
                rows={2}
                defaultValue={product.description}
              />
            </label>
            <div className="check-grid">
              <label className="check">
                <input type="checkbox" name="isIvd" defaultChecked={product.is_ivd === 1} />
                <span>
                  <strong>Diagnostic in vitro</strong>
                </span>
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  name="measuringFunction"
                  defaultChecked={product.measuring_function === 1}
                />
                <span>
                  <strong>Fonction de mesure</strong>
                </span>
              </label>
              <label className="check">
                <input type="checkbox" name="sterile" defaultChecked={product.sterile === 1} />
                <span>
                  <strong>Stérile</strong>
                </span>
              </label>
            </div>
            <div className="form-foot">
              <button className="btn btn-primary" type="submit">
                Enregistrer le cadrage
              </button>
            </div>
          </form>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <p className="eyebrow">Dossiers</p>
              <h2>Passages</h2>
            </div>
          </div>
          {product.assessments.length === 0 ? (
            <div className="empty">
              <p className="empty-title">Aucun passage.</p>
              <p className="empty-body">
                Lancez un dossier pour qualifier les modules et produire un rapport.
              </p>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Référence</th>
                  <th>Statut</th>
                  <th>Classe</th>
                  <th>Modifié</th>
                </tr>
              </thead>
              <tbody>
                {product.assessments.map((assessment) => (
                  <tr key={assessment.id}>
                    <td>
                      <Link className="table-link" href={`/app/evaluations/${assessment.id}`}>
                        {assessment.reference}
                      </Link>
                    </td>
                    <td>
                      <StatusBadge status={assessment.status} />
                    </td>
                    <td>
                      <ClassBadge value={assessment.device_class} />
                    </td>
                    <td className="muted">{formatDate(assessment.updated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <form action={startAssessmentAction} className="panel-inline-action">
            <input type="hidden" name="productId" value={product.id} />
            <button className="btn btn-ghost" type="submit">
              Ouvrir un nouveau passage
            </button>
          </form>
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Architecture</p>
            <h2>Modules du produit</h2>
          </div>
          <span className="muted">
            {product.modules.length} module{product.modules.length > 1 ? "s" : ""}
          </span>
        </div>

        {product.modules.length === 0 ? (
          <div className="empty">
            <p className="empty-title">Aucun module décrit.</p>
            <p className="empty-body">
              Un produit logiciel se qualifie module par module. Ajoutez les briques fonctionnelles,
              y compris les fonctions administratives.
            </p>
          </div>
        ) : (
          <ul className="module-list">
            {product.modules.map((module, index) => (
              <li className="module-row" key={module.id}>
                <span className="module-number">{String(index + 1).padStart(2, "0")}</span>
                <div className="module-row-body">
                  <p className="module-row-name">{module.name}</p>
                  <p className="module-row-desc">{module.description || "Description à compléter."}</p>
                </div>
                <details className="inline-details">
                  <summary>Modifier</summary>
                  <form action={updateModuleAction} className="inline-form">
                    <input type="hidden" name="productId" value={product.id} />
                    <input type="hidden" name="moduleId" value={module.id} />
                    <label className="field">
                      <span>Nom</span>
                      <input className="input" name="name" defaultValue={module.name} required />
                    </label>
                    <label className="field">
                      <span>Description</span>
                      <textarea
                        className="textarea"
                        name="description"
                        rows={2}
                        defaultValue={module.description}
                      />
                    </label>
                    <button className="btn btn-ghost btn-sm" type="submit">
                      Enregistrer
                    </button>
                  </form>
                </details>
                <form action={deleteModuleAction}>
                  <input type="hidden" name="productId" value={product.id} />
                  <input type="hidden" name="moduleId" value={module.id} />
                  <button className="btn btn-danger-ghost btn-sm" type="submit">
                    Retirer
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}

        <form action={addModuleAction} className="inline-form inline-form-bordered">
          <input type="hidden" name="productId" value={product.id} />
          <div className="form-grid">
            <label className="field">
              <span>Nouveau module</span>
              <input className="input" name="name" placeholder="Ex. Mesures sur images" required />
            </label>
            <label className="field">
              <span>Description</span>
              <input className="input" name="description" placeholder="Ce que fait ce module." />
            </label>
          </div>
          <button className="btn btn-ghost" type="submit">
            Ajouter le module
          </button>
        </form>

        <form action={proposeModulesAction} className="inline-form inline-form-bordered">
          <input type="hidden" name="productId" value={product.id} />
          <div>
            <p className="eyebrow">Découpage automatique</p>
            <p className="muted">
              GUIDM propose les modules à partir de la destination, de la description et des
              revendications du produit.
            </p>
          </div>
          <button className="btn btn-primary" type="submit">
            Proposer les modules
          </button>
        </form>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Destination</p>
            <h2>Revendications du fabricant</h2>
          </div>
          <span className="muted">Notice, site, boutiques, plaquettes</span>
        </div>

        {product.claims.length === 0 ? (
          <div className="empty">
            <p className="empty-title">Aucune revendication documentée.</p>
            <p className="empty-body">
              La destination se lit d'abord dans les supports publics. Ajoutez les formulations
              utilisées, même celles qui ne sont pas médicales.
            </p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Support</th>
                <th>Référence</th>
                <th>Formulation</th>
                <th>Nature</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {product.claims.map((claim) => (
                <tr key={claim.id}>
                  <td>{SOURCE_TYPE_LABELS[claim.source_type] ?? claim.source_type}</td>
                  <td className="muted">{claim.source_ref || "—"}</td>
                  <td className="claim-text">« {claim.text} »</td>
                  <td>
                    <form action={updateClaimAction} className="claim-nature-form">
                      <input type="hidden" name="productId" value={product.id} />
                      <input type="hidden" name="claimId" value={claim.id} />
                      <select
                        className={`select select-sm ${claim.medical_claim ? "tag-medical" : ""}`}
                        name="medicalClaim"
                        defaultValue={claim.medical_claim ? "medical" : "nonmedical"}
                        aria-label={`Nature de la revendication « ${claim.text} »`}
                      >
                        <option value="medical">Médicale</option>
                        <option value="nonmedical">Non médicale</option>
                      </select>
                      <button className="btn btn-ghost btn-sm" type="submit">
                        Appliquer
                      </button>
                    </form>
                  </td>
                  <td>
                    <form action={deleteClaimAction}>
                      <input type="hidden" name="productId" value={product.id} />
                      <input type="hidden" name="claimId" value={claim.id} />
                      <button className="btn btn-danger-ghost btn-sm" type="submit">
                        Retirer
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <form action={addClaimAction} className="inline-form inline-form-bordered">
          <input type="hidden" name="productId" value={product.id} />
          <div className="form-grid-3">
            <label className="field">
              <span>Support</span>
              <select className="select" name="sourceType" defaultValue="notice">
                <option value="notice">Notice</option>
                <option value="website">Site web</option>
                <option value="app_store">Boutique d'applications</option>
                <option value="brochure">Plaquette</option>
                <option value="other">Autre</option>
              </select>
            </label>
            <label className="field">
              <span>Référence</span>
              <input className="input" name="sourceRef" placeholder="Ex. Notice 2.3, p. 4" />
            </label>
            <label className="field">
              <span>Nature</span>
              <select className="select" name="medicalClaim" defaultValue="medical">
                <option value="medical">Revendication médicale</option>
                <option value="nonmedical">Revendication non médicale</option>
              </select>
            </label>
          </div>
          <label className="field">
            <span>Formulation exacte</span>
            <input className="input" name="text" placeholder="« Détecte les nodules… »" required />
          </label>
          <button className="btn btn-ghost" type="submit">
            Ajouter la revendication
          </button>
        </form>
      </section>

      <section className="panel panel-danger">
        <div>
          <p className="eyebrow">Zone sensible</p>
          <h2>Supprimer le produit</h2>
          <p className="muted">
            Les modules, revendications et dossiers associés seront supprimés. Cette action est
            irréversible.
          </p>
        </div>
        <form action={deleteProductAction}>
          <input type="hidden" name="productId" value={product.id} />
          <button className="btn btn-danger" type="submit">
            Supprimer définitivement
          </button>
        </form>
      </section>
    </div>
  );
}
