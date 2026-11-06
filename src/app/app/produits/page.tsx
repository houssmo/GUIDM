import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { listProducts } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { ClassBadge, PageHead } from "@/components/ui";

export default async function ProductsPage() {
  const user = await requireUser();
  const products = await listProducts(user.orgId);

  return (
    <div>
      <PageHead
        eyebrow="Inventaire"
        title="Produits"
        description="Chaque produit rassemble ses modules, ses revendications et ses dossiers de qualification."
        actions={
          <Link className="btn btn-primary" href="/app/produits/nouveau">
            Nouveau produit
          </Link>
        }
      />

      <section className="panel">
        {products.length === 0 ? (
          <div className="empty">
            <p className="empty-title">Aucun produit décrit.</p>
            <p className="empty-body">
              Commencez par un produit, puis décrivez son architecture fonctionnelle module par
              module.
            </p>
            <Link className="btn btn-primary" href="/app/produits/nouveau">
              Créer le premier produit
            </Link>
          </div>
        ) : (
          <table className="table table-comfortable">
            <thead>
              <tr>
                <th>Produit</th>
                <th>Fabricant</th>
                <th>Modules</th>
                <th>Dossiers</th>
                <th>Dernière classe</th>
                <th>Modifié</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>
                    <Link className="table-strong" href={`/app/produits/${product.id}`}>
                      {product.name}
                    </Link>
                    <span className="table-sub">v{product.version || "—"}</span>
                  </td>
                  <td>{product.manufacturer || <span className="muted">—</span>}</td>
                  <td>{product.module_count}</td>
                  <td>{product.assessment_count}</td>
                  <td>
                    <ClassBadge value={product.device_class} />
                  </td>
                  <td className="muted">{formatDate(product.updated_at)}</td>
                  <td className="table-actions">
                    <Link className="link-arrow" href={`/app/produits/${product.id}`}>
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
