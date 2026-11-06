import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/app/actions/auth";
import { Brand } from "@/components/brand";
import { Notice } from "@/components/ui";
import { ensureSeed } from "@/lib/bootstrap";
import { getCurrentUser } from "@/lib/auth/session";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string; organisation?: string; nom?: string; email?: string }>;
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
          <p className="eyebrow eyebrow-light">Votre espace</p>
          <blockquote>
            « Une qualification est une position que l'entreprise devra tenir devant un organisme
            notifié, une autorité, un acheteur hospitalier et parfois un concurrent. »
          </blockquote>
          <p className="auth-quote-note">
            Chaque organisation dispose de ses produits, de ses dossiers, de son journal d'activité
            et de ses membres.
          </p>
        </div>
        <ul className="auth-list">
          <li>Produits et architecture module par module</li>
          <li>Dossiers enregistrés et repris à tout moment</li>
          <li>Rapports imprimables avec sources</li>
          <li>Journal des actions et gestion des accès</li>
        </ul>
      </aside>

      <main className="auth-main">
        <div className="auth-card">
          <p className="eyebrow">Création</p>
          <h1>Créer une organisation</h1>
          <p className="auth-lede">
            Vous devenez administrateur de l'espace. Vous pourrez ensuite ajouter vos collègues.
          </p>

          {params.erreur ? <Notice tone="error">{params.erreur}</Notice> : null}

          <form action={registerAction} className="form">
            <label className="field">
              <span>Nom de l'organisation</span>
              <input
                className="input"
                name="organisation"
                defaultValue={params.organisation ?? ""}
                placeholder="Ex. MediSoft Labs"
                required
              />
            </label>
            <label className="field">
              <span>Votre nom</span>
              <input className="input" name="nom" defaultValue={params.nom ?? ""} required />
            </label>
            <label className="field">
              <span>Adresse électronique</span>
              <input
                className="input"
                type="email"
                name="email"
                autoComplete="email"
                defaultValue={params.email ?? ""}
                required
              />
            </label>
            <div className="form-grid">
              <label className="field">
                <span>Mot de passe</span>
                <input
                  className="input"
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  minLength={10}
                  required
                />
                <small>10 caractères minimum, lettres et chiffres.</small>
              </label>
              <label className="field">
                <span>Confirmation</span>
                <input
                  className="input"
                  type="password"
                  name="confirm"
                  autoComplete="new-password"
                  minLength={10}
                  required
                />
              </label>
            </div>
            <button className="btn btn-primary btn-block" type="submit">
              Créer l'organisation
            </button>
          </form>

          <p className="auth-switch">
            Déjà un compte ? <Link href="/login">Se connecter</Link>
          </p>
          <p className="disclaimer disclaimer-compact">
            <strong>Outil pédagogique, sans valeur réglementaire.</strong> Ne saisissez aucune donnée
            réelle de patient ou d'entreprise.
          </p>
        </div>
      </main>
    </div>
  );
}
