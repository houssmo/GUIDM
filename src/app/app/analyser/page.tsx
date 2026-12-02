import Link from "next/link";
import { analyseFicheAction } from "@/app/actions/analysis";
import { ManualAssessmentForm } from "@/components/manual-assessment-form";
import { Disclaimer, Notice, PageHead } from "@/components/ui";

export default function AnalyserPage() {
  return (
    <div>
      <PageHead
        eyebrow="Import"
        title="Importer une fiche existante"
        description="Collez la fiche complète pour créer d'un coup le produit, ses modules et un dossier ; ou décrivez le produit à la main dans la saisie guidée."
        actions={
          <Link className="btn btn-ghost" href="/app/produits/nouveau">
            Créer un produit sans fiche
          </Link>
        }
      />

      <Notice tone="info">
        Le parcours habituel part du produit :{" "}
        <strong>Produits → fiche produit → Nouveau dossier → modules</strong>. L'import sert quand la
        fiche existe déjà : elle est lue, le produit et les modules sont créés, puis le moteur de
        règles reste seul juge de la qualification et de la classe.
      </Notice>

      <div className="analysis-layout">
        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <div>
                <p className="eyebrow">Fiche complète</p>
                <h2>Coller une fiche</h2>
                <p className="section-lede">
                  Revendications, description, finalités déclarées et tableau d'architecture (M1,
                  M2…). Chaque ligne du tableau devient un module, y compris les fonctions
                  administratives.
                </p>
              </div>
            </div>
            <form action={analyseFicheAction} className="form">
              <label className="field">
                <span>Fiche produit</span>
                <textarea
                  className="textarea"
                  name="fiche"
                  rows={12}
                  minLength={100}
                  required
                  placeholder={
                    "Fiche P1 : Nom du produit Éditeur Raison sociale · Statut : …\nDescription : …\nFinalités déclarées : …\nArchitecture fonctionnelle\nM1 Nom du module Fonction réalisée, pour qui, avec quelles entrées et sorties.\nM2 Nom du module Fonction réalisée…\nCas d'usage : …"
                  }
                />
              </label>
              <div className="form-foot">
                <button className="btn btn-primary" type="submit">
                  Analyser et ouvrir le dossier
                </button>
              </div>
            </form>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <p className="eyebrow">Sans fiche</p>
                <h2>Saisie guidée</h2>
                <p className="section-lede">
                  Quelques questions suffisent : une fonction logicielle est évaluée, puis le dossier
                  peut être complété module par module.
                </p>
              </div>
            </div>
            <ManualAssessmentForm />
          </section>
        </div>

        <aside className="stack">
          <section className="panel panel-tight">
            <p className="eyebrow">Ce que l'outil déduit</p>
            <ol className="mini-steps">
              <li>Statut revendiqué et revendications</li>
              <li>Nature réelle du traitement des données</li>
              <li>Place du professionnel de santé dans la décision</li>
              <li>Gravité du risque en cas d'erreur</li>
              <li>Qualification, classe, conséquences et points à vérifier</li>
            </ol>
          </section>

          <section className="panel panel-tight panel-method">
            <p className="eyebrow">Règle de lecture</p>
            <p className="analysis-note">
              Le statut déclaré par l'éditeur n'est pas repris comme conclusion : il est confronté aux
              fonctions et aux revendications. Le moteur applique ensuite la MDCG 2019-11 et la règle 11,
              sans que vous ayez à cocher les règles vous-même.
            </p>
          </section>

          <section className="panel panel-tight">
            <Disclaimer compact />
          </section>
        </aside>
      </div>
    </div>
  );
}
