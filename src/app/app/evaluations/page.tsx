import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { listAssessments } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { ClassBadge, PageHead, StatusBadge, VerdictBadge } from "@/components/ui";

export default async function AssessmentsPage() {
  const user = await requireUser();
  const assessments = await listAssessments(user.orgId);
  const drafts = assessments.filter((a) => a.status === "draft");
  const finalized = assessments.filter((a) => a.status === "finalized");

  return (
    <div>
      <PageHead
        eyebrow="Dossiers"
        title="Passages"
        description="Chaque dossier conserve les réponses, la qualification, le périmètre, la classe et les conséquences. Un dossier finalisé peut être rouvert."
        actions={
          <Link className="btn btn-ghost" href="/app/produits">
            Choisir un produit
          </Link>
        }
      />

      <div className="tabs-strip">
        <span>
          {assessments.length} dossier{assessments.length > 1 ? "s" : ""}
        </span>
        <span className="muted">
          {drafts.length} brouillon{drafts.length > 1 ? "s" : ""} · {finalized.length} finalisé
          {finalized.length > 1 ? "s" : ""}
        </span>
      </div>

      <section className="panel">
        {assessments.length === 0 ? (
          <div className="empty">
            <p className="empty-title">Aucun passage enregistré.</p>
            <p className="empty-body">
              Ouvrez un produit, vérifiez son cadrage, puis lancez un dossier depuis sa fiche.
            </p>
            <Link className="btn btn-primary" href="/app/produits">
              Ouvrir un produit
            </Link>
          </div>
        ) : (
          <table className="table table-comfortable">
            <thead>
              <tr>
                <th>Référence</th>
                <th>Produit</th>
                <th>Statut</th>
                <th>Résultat</th>
                <th>Classe</th>
                <th>Modifié</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {assessments.map((assessment) => (
                <tr key={assessment.id}>
                  <td>
                    <Link className="table-strong" href={`/app/evaluations/${assessment.id}`}>
                      {assessment.reference}
                    </Link>
                  </td>
                  <td>
                    {assessment.product_name}
                    {assessment.product_version ? (
                      <span className="table-sub">v{assessment.product_version}</span>
                    ) : null}
                  </td>
                  <td>
                    <StatusBadge status={assessment.status} />
                  </td>
                  <td>{assessment.verdict ? <VerdictBadge value={assessment.verdict} /> : <span className="muted">—</span>}</td>
                  <td>
                    <ClassBadge value={assessment.device_class} />
                  </td>
                  <td className="muted">{formatDate(assessment.updated_at)}</td>
                  <td className="table-actions">
                    <Link className="link-arrow" href={`/app/evaluations/${assessment.id}`}>
                      Ouvrir →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
