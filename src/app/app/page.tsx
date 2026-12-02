import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { listAssessments, listProducts } from "@/lib/data";
import { formatDate, todayLong } from "@/lib/format";
import { ClassBadge, PageHead, StatusBadge, VerdictBadge } from "@/components/ui";

export default async function DashboardPage() {
  const user = await requireUser();
  const [products, assessments] = await Promise.all([listProducts(user.orgId), listAssessments(user.orgId)]);

  const drafts = assessments.filter((a) => a.status === "draft");
  const finalized = assessments.filter((a) => a.status === "finalized");
  const highClass = finalized.filter((a) => a.device_class && a.device_class !== "I");
  const recent = assessments.slice(0, 6);
  const productsWithoutAssessment = products.filter((p) => p.assessment_count === 0);
  const firstName = user.name.split(" ")[0];

  return (
    <div>
      <PageHead
        eyebrow={todayLong()}
        title={`Bonjour ${firstName}.`}
        description="Voici l'état de vos produits et de vos dossiers de qualification."
        actions={
          <>
            <Link className="btn btn-primary" href="/app/produits/nouveau">
              Nouveau produit
            </Link>
            <Link className="btn btn-ghost" href="/app/analyser">
              Importer une fiche
            </Link>
          </>
        }
      />

      <div className="kpi-grid">
        <div className="kpi">
          <p className="kpi-label">Produits suivis</p>
          <p className="kpi-value">{products.length}</p>
          <p className="kpi-note">Architectures décrites</p>
        </div>
        <div className="kpi">
          <p className="kpi-label">Dossiers ouverts</p>
          <p className="kpi-value">{drafts.length}</p>
          <p className="kpi-note">À compléter ou à réviser</p>
        </div>
        <div className="kpi">
          <p className="kpi-label">Dossiers finalisés</p>
          <p className="kpi-value">{finalized.length}</p>
          <p className="kpi-note">Rapports disponibles</p>
        </div>
        <div className="kpi">
          <p className="kpi-label">Classe IIa et au-delà</p>
          <p className="kpi-value">{highClass.length}</p>
          <p className="kpi-note">Organisme notifié requis</p>
        </div>
      </div>

      <div className="dash-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <p className="eyebrow">Dossiers</p>
              <h2>Passages récents</h2>
            </div>
            <Link className="link-arrow" href="/app/evaluations">
              Tous les dossiers →
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="empty">
              <p className="empty-title">Aucun dossier pour l'instant.</p>
              <p className="empty-body">
                Ouvrez un produit, décrivez ses modules, puis lancez un passage.
              </p>
              <Link className="btn btn-primary" href="/app/produits/nouveau">
                Créer un produit
              </Link>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Référence</th>
                  <th>Produit</th>
                  <th>Statut</th>
                  <th>Classe</th>
                  <th>Modifié</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((assessment) => (
                  <tr key={assessment.id}>
                    <td>
                      <Link className="table-link" href={`/app/evaluations/${assessment.id}`}>
                        {assessment.reference}
                      </Link>
                    </td>
                    <td>
                      {assessment.product_name}
                      {assessment.product_version ? (
                        <span className="muted"> · v{assessment.product_version}</span>
                      ) : null}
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
        </section>

        <aside className="stack">
          <section className="panel panel-tight">
            <p className="eyebrow">À traiter</p>
            <h2>Prochaines étapes</h2>
            <ul className="todo-list">
              {drafts.length > 0 ? (
                <li>
                  <span className="todo-dot" />
                  <div>
                    <strong>
                      {drafts.length} dossier{drafts.length > 1 ? "s" : ""} en brouillon
                    </strong>
                    <p>Reprenez les réponses pour finaliser le rapport.</p>
                    <Link className="link-arrow" href="/app/evaluations">
                      Ouvrir les dossiers →
                    </Link>
                  </div>
                </li>
              ) : null}
              {productsWithoutAssessment.length > 0 ? (
                <li>
                  <span className="todo-dot" />
                  <div>
                    <strong>
                      {productsWithoutAssessment.length} produit
                      {productsWithoutAssessment.length > 1 ? "s" : ""} sans dossier
                    </strong>
                    <p>Lancez un premier passage pour qualifier le périmètre.</p>
                    <Link
                      className="link-arrow"
                      href={`/app/produits/${productsWithoutAssessment[0].id}`}
                    >
                      Ouvrir {productsWithoutAssessment[0].name} →
                    </Link>
                  </div>
                </li>
              ) : null}
              {drafts.length === 0 && productsWithoutAssessment.length === 0 ? (
                <li>
                  <span className="todo-dot todo-dot-ok" />
                  <div>
                    <strong>Tout est à jour</strong>
                    <p>Les dossiers ouverts sont finalisés. Pensez à revoir les produits modifiés.</p>
                  </div>
                </li>
              ) : null}
            </ul>
          </section>

          <section className="panel panel-tight">
            <p className="eyebrow">Parcours</p>
            <h2>Trois étapes</h2>
            <ol className="mini-steps">
              <li>
                <Link href="/app/produits/nouveau">Décrire le produit</Link>
              </li>
              <li>
                <Link href="/app/produits">Ouvrir un dossier</Link>
              </li>
              <li>
                <Link href="/app/evaluations">Déduire, vérifier, finaliser</Link>
              </li>
            </ol>
            <Link className="link-arrow" href="/app/produits/nouveau">
              Créer un produit →
            </Link>
          </section>

          <section className="panel panel-tight panel-method">
            <p className="eyebrow">Méthode</p>
            <h2>Le raisonnement en cinq passages</h2>
            <ol className="mini-steps">
              <li>Destination</li>
              <li>Qualification module par module</li>
              <li>Périmètre du dispositif</li>
              <li>Classification et règles</li>
              <li>Conséquences et rapport</li>
            </ol>
            <Link className="link-arrow" href="/app/bibliotheque">
              Bibliothèque réglementaire →
            </Link>
          </section>
        </aside>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Produits</p>
            <h2>Architectures suivies</h2>
          </div>
          <Link className="link-arrow" href="/app/produits">
            Tous les produits →
          </Link>
        </div>
        {products.length === 0 ? (
          <div className="empty">
            <p className="empty-title">Aucun produit décrit.</p>
            <Link className="btn btn-primary" href="/app/produits/nouveau">
              Créer un produit
            </Link>
          </div>
        ) : (
          <div className="product-grid">
            {products.slice(0, 6).map((product) => (
              <Link className="product-card" href={`/app/produits/${product.id}`} key={product.id}>
                <div className="product-card-top">
                  <p className="product-card-version">v{product.version || "—"}</p>
                  <ClassBadge value={product.device_class} />
                </div>
                <h3>{product.name}</h3>
                <p className="product-card-meta">
                  {product.module_count} module{product.module_count > 1 ? "s" : ""} ·{" "}
                  {product.assessment_count} dossier{product.assessment_count > 1 ? "s" : ""}
                </p>
                <p className="product-card-foot">{formatDate(product.updated_at)}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
