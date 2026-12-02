"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const GROUPS = [
  {
    label: "Travail",
    links: [
      { href: "/app", label: "Tableau de bord", index: "01" },
      { href: "/app/produits", label: "Produits", index: "02" },
      { href: "/app/evaluations", label: "Dossiers", index: "03" },
      { href: "/app/analyser", label: "Importer une fiche", index: "04" },
    ],
  },
  {
    label: "Ressources",
    links: [{ href: "/app/bibliotheque", label: "Bibliothèque réglementaire", index: "05" }],
  },
  {
    label: "Organisation",
    links: [{ href: "/app/equipe", label: "Équipe et journal", index: "06" }],
  },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <nav className="app-nav" aria-label="Navigation principale">
      {GROUPS.map((group) => (
        <div className="nav-group" key={group.label}>
          <p className="nav-label">{group.label}</p>
          {group.links.map((link) => {
            const active =
              link.href === "/app" ? pathname === "/app" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`nav-link ${active ? "nav-link-active" : ""}`}
              >
                <span className="nav-index" aria-hidden="true">
                  {link.index}
                </span>
                {link.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
