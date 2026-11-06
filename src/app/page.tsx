import Link from "next/link";
import { Brand } from "@/components/brand";
import { Disclaimer } from "@/components/ui";
import { METHOD_STEPS } from "@/lib/library";

const HERO_MODULES = [
  { name: "Détection assistée de nodules", result: "Dispositif médical", tone: "dm" },
  { name: "Poste de lecture et mesures", result: "Nécessaire au DM", tone: "support" },
  { name: "Facturation et reporting", result: "Hors périmètre", tone: "out" },
];

export default function LandingPage() {
  return (
    <div className="public">
      <header className="public-header">
        <Brand />
        <nav className="public-nav" aria-label="Navigation">
          <a href="#methode">La méthode</a>
          <a href="#preuve">Traçabilité</a>
          <a href="#limites">Limites</a>
        </nav>
        <div className="public-actions">
          <Link className="btn btn-ghost" href="/login">
            Se connecter
          </Link>
          <Link className="btn btn-primary" href="/login">
            Ouvrir la démonstration
          </Link>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">Règlement (UE) 2017/745 · Logiciels de santé</p>
            <h1>Qualifier, délimiter, classer. Puis décider.</h1>
            <p className="hero-lede">
              GUIDM conduit l'analyse d'un produit logiciel module par module, délimite la part qui
              relève du dispositif médical, applique la règle 11 et produit un rapport dont chaque
              étape cite sa source.
            </p>
            <div className="hero-cta">
              <Link className="btn btn-primary btn-lg" href="/login">
                Ouvrir la démonstration
              </Link>
              <a className="btn btn-ghost btn-lg" href="#methode">
                Voir la méthode
              </a>
            </div>
            <p className="hero-note">
              Démonstration ouverte avec un jeu de données fictif. Aucune donnée réelle de patient
              ou d'entreprise.
            </p>
          </div>

          <aside className="dossier-card" aria-label="Exemple de résultat">
            <div className="dossier-top">
              <span className="dossier-ref">DOSSIER GUIDM-2026-0142</span>
              <span className="dossier-status">Brouillon</span>
            </div>
            <div className="dossier-product">
              <div>
                <p className="dossier-name">PneumoIA</p>
                <p className="dossier-meta">MediSoft Labs · version 2.3</p>
              </div>
              <span className="class-badge class-iia class-badge-lg">Classe IIa</span>
            </div>
            <div className="dossier-lines">
              {HERO_MODULES.map((module) => (
                <div className="dossier-line" key={module.name}>
                  <span>{module.name}</span>
                  <span className={`verdict verdict-${module.tone}`}>{module.result}</span>
                </div>
              ))}
            </div>
            <div className="dossier-rule">
              <p className="dossier-rule-label">Règle appliquée</p>
              <p className="dossier-rule-text">
                Règle 11 a) — information utilisée pour une décision diagnostique. Grille MDCG :
                éclaire / situation grave → IIa.
              </p>
            </div>
            <div className="dossier-foot">
              <span>8 règles citées</span>
              <span>3 sources consultables</span>
            </div>
          </aside>
        </section>

        <section className="section section-methode" id="methode">
          <div className="section-head">
            <p className="eyebrow">La méthode</p>
            <h2>Cinq passages, un raisonnement continu.</h2>
            <p className="section-lede">
              La qualification conditionne la classification, qui conditionne la procédure de
              conformité. GUIDM rend cet enchaînement explicite, révisable et opposable dans le
              dossier.
            </p>
          </div>
          <ol className="method-grid">
            {METHOD_STEPS.map((step) => (
              <li className="method-card" key={step.number}>
                <span className="method-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="section section-proof" id="preuve">
          <div className="proof">
            <p className="eyebrow">Ce que produit GUIDM</p>
            <h2>Un dossier que l'on peut défendre.</h2>
            <ul className="proof-list">
              <li>
                <strong>Le périmètre du dispositif médical</strong>
                <span>
                  Modules médicaux, fonctions nécessaires au fonctionnement, modules hors périmètre
                  et interfaces : la frontière est écrite, pas supposée.
                </span>
              </li>
              <li>
                <strong>La classe et son raisonnement</strong>
                <span>
                  Règle 11, grille importance / gravité, règles 15 et 22, règle d'application 3.3 et
                  règle la plus stricte. Les lectures concurrentes sont signalées.
                </span>
              </li>
              <li>
                <strong>Les conséquences opérationnelles</strong>
                <span>
                  Procédure d'évaluation, intervention ou non d'un organisme notifié, obligations du
                  fabricant et jalons de mise sur le marché.
                </span>
              </li>
              <li>
                <strong>La traçabilité</strong>
                <span>
                  Chaque règle cite son texte, son article et, lorsque c'est utile, l'extrait qui la
                  fonde. Le rapport imprimé reprend l'ensemble.
                </span>
              </li>
            </ul>
          </div>
          <div className="perimeter-card">
            <p className="eyebrow">Exemple de périmètre</p>
            <div className="perimeter-columns">
              <div>
                <p className="perimeter-title">Dispositif médical</p>
                <p className="perimeter-item">Détection assistée</p>
                <p className="perimeter-item">Mesures sur images</p>
              </div>
              <div>
                <p className="perimeter-title">Nécessaire au DM</p>
                <p className="perimeter-item">Dossier patient</p>
                <p className="perimeter-item">Authentification</p>
              </div>
              <div>
                <p className="perimeter-title">Hors périmètre</p>
                <p className="perimeter-item">Facturation</p>
                <p className="perimeter-item">Agenda</p>
              </div>
            </div>
            <p className="perimeter-note">
              Les fonctions nécessaires au dispositif ne sont pas certifiées séparément : elles sont
              décrites et évaluées avec lui.
            </p>
          </div>
        </section>

        <section className="section section-sources">
          <div className="section-head">
            <p className="eyebrow">Fondements</p>
            <h2>Les textes, pas les intuitions.</h2>
          </div>
          <div className="source-strip">
            <div>
              <p className="source-strip-ref">Règlement (UE) 2017/745</p>
              <p>Annexe VIII, règles d'application 3.1 à 3.7 et règle 11</p>
            </div>
            <div>
              <p className="source-strip-ref">MDCG 2019-11 rév.1</p>
              <p>Qualification et classification des logiciels, annexes III et IV</p>
            </div>
            <div>
              <p className="source-strip-ref">MDCG 2021-24</p>
              <p>Principes généraux de classification des dispositifs</p>
            </div>
            <div>
              <p className="source-strip-ref">Règlement (UE) 2024/1689</p>
              <p>Articulation avec les systèmes d'intelligence artificielle à haut risque</p>
            </div>
          </div>
        </section>

        <section className="section section-limits" id="limites">
          <div className="limits">
            <div>
              <p className="eyebrow">Limites assumées</p>
              <h2>Un outil de travail, pas une conclusion.</h2>
            </div>
            <div className="limits-copy">
              <p>
                Une qualification réglementaire est une position argumentée, que l'entreprise devra
                tenir devant un organisme notifié, une autorité et parfois un juge. GUIDM aide à la
                construire, à la documenter et à la réviser.
              </p>
              <p>
                Les zones grises ne sont pas masquées : elles sont présentées avec les lectures
                possibles et une recommandation d'arbitrage.
              </p>
              <Disclaimer />
            </div>
          </div>
        </section>

        <section className="cta-band">
          <div>
            <p className="eyebrow">Prêt à qualifier</p>
            <h2>Ouvrez un dossier, décrivez vos modules, lisez le résultat.</h2>
          </div>
          <div className="cta-band-actions">
            <Link className="btn btn-light btn-lg" href="/login">
              Ouvrir la démonstration
            </Link>
            <Link className="btn btn-outline-light btn-lg" href="/register">
              Créer une organisation
            </Link>
          </div>
        </section>
      </main>

      <footer className="public-footer">
        <div>
          <Brand />
          <p className="footer-note">
            Outil pédagogique développé dans le cadre du Master SNPS — 2IS, UPJV Amiens.
          </p>
        </div>
        <div className="footer-links">
          <Link href="/login">Connexion</Link>
          <Link href="/register">Créer un compte</Link>
          <a href="#methode">Méthode</a>
        </div>
        <p className="footer-legal">
          Aucune donnée réelle de patient ou d'entreprise. Les textes cités restent la référence.
        </p>
      </footer>
    </div>
  );
}
