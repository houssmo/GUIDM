import { addMemberAction, removeMemberAction, renameOrgAction, updateMemberRoleAction } from "@/app/actions/team";
import { requireUser } from "@/lib/auth/session";
import { listAudit } from "@/lib/audit";
import { listTeam } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { Notice, PageHead } from "@/components/ui";

export default async function TeamPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; erreur?: string }>;
}) {
  const user = await requireUser();
  const messages = await searchParams;
  const [members, audit] = await Promise.all([listTeam(user.orgId), listAudit(user.orgId)]);
  const isAdmin = user.role === "admin";

  return (
    <div>
      <PageHead
        eyebrow="Organisation"
        title="Équipe et journal"
        description="Les membres de l'espace, leurs droits et la trace des actions conduites sur les dossiers."
      />

      {messages.ok ? <Notice tone="success">{messages.ok}</Notice> : null}
      {messages.erreur ? <Notice tone="error">{messages.erreur}</Notice> : null}

      <div className="two-col two-col-wide">
        <section className="panel">
          <div className="panel-head">
            <div>
              <p className="eyebrow">Membres</p>
              <h2>{members.length} compte{members.length > 1 ? "s" : ""}</h2>
            </div>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Adresse</th>
                <th>Rôle</th>
                <th>Créé le</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id}>
                  <td className="table-strong">{member.name}</td>
                  <td className="muted">{member.email}</td>
                  <td>
                    {isAdmin && member.id !== user.id ? (
                      <form action={updateMemberRoleAction} className="role-form">
                        <input type="hidden" name="userId" value={member.id} />
                        <select className="select select-sm" name="role" defaultValue={member.role}>
                          <option value="member">Membre</option>
                          <option value="admin">Administrateur</option>
                        </select>
                        <button className="btn btn-ghost btn-sm" type="submit">
                          Appliquer
                        </button>
                      </form>
                    ) : (
                      <span className="tag tag-neutral">
                        {member.role === "admin" ? "Administrateur" : "Membre"}
                      </span>
                    )}
                  </td>
                  <td className="muted">{formatDateTime(member.created_at)}</td>
                  <td>
                    {isAdmin && member.id !== user.id ? (
                      <form action={removeMemberAction}>
                        <input type="hidden" name="userId" value={member.id} />
                        <button className="btn btn-danger-ghost btn-sm" type="submit">
                          Retirer
                        </button>
                      </form>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <aside className="stack">
          <section className="panel panel-tight">
            <p className="eyebrow">Espace</p>
            <h2>{user.orgName}</h2>
            {isAdmin ? (
              <form action={renameOrgAction} className="form">
                <label className="field">
                  <span>Nom de l'organisation</span>
                  <input className="input" name="name" defaultValue={user.orgName} required />
                </label>
                <button className="btn btn-ghost btn-sm" type="submit">
                  Renommer
                </button>
              </form>
            ) : (
              <p className="muted">Seul un administrateur peut modifier le nom de l'organisation.</p>
            )}
          </section>

          {isAdmin ? (
            <section className="panel panel-tight">
              <p className="eyebrow">Accès</p>
              <h2>Ajouter un membre</h2>
              <p className="muted">
                Créez le compte et communiquez le mot de passe temporaire à votre collègue. Aucun
                courriel n'est envoyé.
              </p>
              <form action={addMemberAction} className="form">
                <label className="field">
                  <span>Nom</span>
                  <input className="input" name="name" required />
                </label>
                <label className="field">
                  <span>Adresse électronique</span>
                  <input className="input" type="email" name="email" required />
                </label>
                <label className="field">
                  <span>Mot de passe temporaire</span>
                  <input className="input" type="text" name="password" minLength={10} required />
                </label>
                <label className="field">
                  <span>Rôle</span>
                  <select className="select" name="role" defaultValue="member">
                    <option value="member">Membre</option>
                    <option value="admin">Administrateur</option>
                  </select>
                </label>
                <button className="btn btn-primary" type="submit">
                  Créer le compte
                </button>
              </form>
            </section>
          ) : (
            <section className="panel panel-tight">
              <p className="eyebrow">Accès</p>
              <h2>Vos droits</h2>
              <p className="muted">
                Vous pouvez créer des produits, conduire des dossiers et produire des rapports. La
                gestion des membres est réservée aux administrateurs.
              </p>
            </section>
          )}
        </aside>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Traçabilité</p>
            <h2>Journal des actions</h2>
          </div>
          <span className="muted">{audit.length} entrées récentes</span>
        </div>
        {audit.length === 0 ? (
          <p className="muted">Aucune action enregistrée.</p>
        ) : (
          <table className="table table-compact">
            <thead>
              <tr>
                <th>Date</th>
                <th>Acteur</th>
                <th>Action</th>
                <th>Objet</th>
              </tr>
            </thead>
            <tbody>
              {audit.map((entry) => (
                <tr key={entry.id}>
                  <td className="muted">{formatDateTime(entry.created_at)}</td>
                  <td>{entry.actor_name}</td>
                  <td>{entry.action}</td>
                  <td className="muted">
                    {entry.entity_type}
                    {entry.detail ? ` · ${entry.detail}` : ""}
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
