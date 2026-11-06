import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { AppNav } from "@/components/app-nav";
import { Brand } from "@/components/brand";
import { ensureSeed } from "@/lib/bootstrap";
import { requireUser } from "@/lib/auth/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await ensureSeed();
  const user = await requireUser();
  const initials = user.name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="app">
      <aside className="sidebar">
        <Brand light />
        <AppNav />
        <div className="sidebar-foot">
          <p className="nav-label">Espace de travail</p>
          <p className="sidebar-org">{user.orgName}</p>
          <div className="sidebar-user">
            <span className="avatar avatar-light">{initials}</span>
            <div>
              <p>{user.name}</p>
              <span>{user.role === "admin" ? "Administrateur" : "Membre"}</span>
            </div>
          </div>
          <form action={logoutAction}>
            <button className="btn btn-sidebar" type="submit">
              Se déconnecter
            </button>
          </form>
          <p className="sidebar-legal">
            Outil pédagogique,
            <br />
            sans valeur réglementaire.
          </p>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-crumbs">
            <Link href="/app">Espace</Link>
            <span aria-hidden="true">/</span>
            <span>{user.orgName}</span>
          </div>
          <div className="topbar-user">
            <span className="topbar-name">{user.name}</span>
            <span className="avatar">{initials}</span>
          </div>
        </header>
        <main className="content">{children}</main>
        <footer className="app-footer">
          <span>GUIDM · Guide du dispositif médical</span>
          <span>Règlement (UE) 2017/745 · MDCG 2019-11 rév.1</span>
          <span>Outil pédagogique, sans valeur réglementaire</span>
        </footer>
      </div>
    </div>
  );
}
