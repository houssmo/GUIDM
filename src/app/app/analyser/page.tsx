import { ManualAssessmentForm } from "@/components/manual-assessment-form";
import { Disclaimer, Notice, PageHead } from "@/components/ui";

export default function AnalyserPage() {
  return (
    <div>
      <PageHead
        eyebrow="Saisie guidée"
        title="Évaluer un produit"
        description="Renseignez les caractéristiques du produit. Le moteur applique la MDCG 2019-11 et la règle 11, puis ouvre un dossier avec la qualification, le périmètre et la classe."
      />

      <Notice tone="info">
        Aucune fiche pré-rédigée n'est nécessaire. Vous décrivez les revendications, le traitement des
        données et le risque clinique ; le moteur de règles reste seul juge de la qualification et de la
        classe.
      </Notice>

      <div className="analysis-layout">
        <section className="panel">
          <ManualAssessmentForm />
        </section>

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
