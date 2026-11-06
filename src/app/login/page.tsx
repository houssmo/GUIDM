import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction } from "@/app/actions/auth";
import { Brand } from "@/components/brand";
import { Notice } from "@/components/ui";
import { ensureSeed } from "@/lib/bootstrap";
import { getCurrentUser } from "@/lib/auth/session";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  await ensureSeed();
  const user = await getCurrentUser();
  if (user) redirect("/app");
  const params = await searchParams;

  return (
    <div className="auth">
      <aside className="auth-aside">
        <Brand light />
        <div className="auth-quote">
          <p className="eyebrow eyebrow-light">Règle 11 · annexe VIII</p>
          <blockquote>
            « Les logiciels destinés à fournir des informations utilisées pour prendre des décisions
            à des fins diagnostiques ou thérapeutiques relèvent de la classe IIa… »
          </blockquote>
          <p className="auth-quote-note">
            Le texte fixe le plancher. La destination, la place de l'information dans la décision et
            la gravité de l'erreur décident du palier.
          </p>
        </div>
        <div className="auth-demo">
          <p className="eyebrow eyebrow-light">Compte de démonstration</p>
          <dl>
            <div>
              <dt>Adresse</dt>
              <dd>demo@guidm.fr</dd>
            </div>
            <div>
              <dt>Mot de passe</dt>
              <dd>Guidm2026!</dd>
            </div>
          </dl>
          <p className="auth-demo-note">
            Données fictives. Vous pouvez aussi créer votre propre organisation.
          </p>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-card">
          <p className="eyebrow">Connexion</p>
          <h1>Reprendre un dossier</h1>
          <p className="auth-lede">
            Accédez à vos produits, à vos dossiers de qualification et à leurs rapports.
          </p>

          {params.erreur ? <Notice tone="error">{params.erreur}</Notice> : null}

          <form action={loginAction} className="form">
            <label className="field">
              <span>Adresse électronique</span>
              <input
                className="input"
                type="email"
                name="email"
                autoComplete="email"
                defaultValue="demo@guidm.fr"
                required
              />
            </label>
            <label className="field">
              <span>Mot de passe</span>
              <input
                className="input"
                type="password"
                name="password"
                autoComplete="current-password"
                defaultValue="Guidm2026!"
                required
              />
            </label>
            <button className="btn btn-primary btn-block" type="submit">
              Se connecter
            </button>
          </form>

          <p className="auth-switch">
            Pas encore de compte ? <Link href="/register">Créer une organisation</Link>
          </p>
          <p className="disclaimer disclaimer-compact">
            <strong>Outil pédagogique, sans valeur réglementaire.</strong> N'utilisez aucune donnée
            réelle de patient ou d'entreprise.
          </p>
        </div>
      </main>
    </div>
  );
}
