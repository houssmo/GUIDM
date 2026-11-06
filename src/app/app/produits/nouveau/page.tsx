import Link from "next/link";
import { createProductAction } from "@/app/actions/products";
import { Notice, PageHead } from "@/components/ui";

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="narrow">
      <Link className="back-link" href="/app/produits">
        ← Produits
      </Link>
      <PageHead
        eyebrow="Nouveau produit"
        title="Décrire le produit"
        description="La destination saisie ici fonde la qualification. Elle doit reprendre les revendications que le fabricant assume publiquement."
      />

      {params.erreur ? <Notice tone="error">{params.erreur}</Notice> : null}

      <form action={createProductAction} className="panel form">
        <div className="form-section">
          <p className="eyebrow">Identification</p>
          <div className="form-grid">
            <label className="field">
              <span>Nom du produit *</span>
              <input className="input" name="name" placeholder="Ex. PneumoIA" required />
            </label>
            <label className="field">
              <span>Fabricant</span>
              <input className="input" name="manufacturer" placeholder="Raison sociale" />
            </label>
            <label className="field">
              <span>Version</span>
              <input className="input" name="version" placeholder="Ex. 2.3" />
            </label>
            <label className="field">
              <span>Type de produit</span>
              <select className="select" name="claimsConsistency" defaultValue="unknown">
                <option value="unknown">Cohérence des revendications non vérifiée</option>
                <option value="consistent">Revendications cohérentes</option>
                <option value="partial">Partiellement cohérentes</option>
                <option value="inconsistent">Incohérentes</option>
              </select>
            </label>
          </div>
        </div>

        <div className="form-section">
          <p className="eyebrow">Destination</p>
          <label className="field">
            <span>Destination revendiquée *</span>
            <textarea
              className="textarea"
              name="intendedPurpose"
              rows={4}
              placeholder="Finalité médicale, population visée, place de l'utilisateur dans la décision…"
              required
            />
            <small>
              Reprenez la formulation de la notice ou du site. Une destination floue produit une
              classification fragile.
            </small>
          </label>
          <label className="field">
            <span>Description fonctionnelle</span>
            <textarea
              className="textarea"
              name="description"
              rows={3}
              placeholder="Ce que fait le produit, pour qui, dans quel contexte d'usage."
            />
          </label>
        </div>

        <div className="form-section">
          <p className="eyebrow">Caractéristiques réglementaires</p>
          <div className="check-grid">
            <label className="check">
              <input type="checkbox" name="isIvd" />
              <span>
                <strong>Diagnostic in vitro</strong>
                <small>Les données proviennent d'examens sur échantillons biologiques.</small>
              </span>
            </label>
            <label className="check">
              <input type="checkbox" name="measuringFunction" />
              <span>
                <strong>Fonction de mesure</strong>
                <small>Le dispositif réalise une mesure soumise à des exigences métrologiques.</small>
              </span>
            </label>
            <label className="check">
              <input type="checkbox" name="sterile" />
              <span>
                <strong>Dispositif stérile</strong>
                <small>La mise sur le marché implique un état stérile.</small>
              </span>
            </label>
          </div>
        </div>

        <div className="form-foot">
          <Link className="btn btn-ghost" href="/app/produits">
            Annuler
          </Link>
          <button className="btn btn-primary" type="submit">
            Créer le produit
          </button>
        </div>
      </form>
    </div>
  );
}
