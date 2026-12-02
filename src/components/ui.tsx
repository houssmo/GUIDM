import type { ReactNode } from "react";
import { getSource } from "@/lib/engine";

const CLASS_LABELS: Record<string, string> = {
  I: "Classe I",
  IIa: "Classe IIa",
  IIb: "Classe IIb",
  III: "Classe III",
};

export function ClassBadge({ value, large = false }: { value: string | null | undefined; large?: boolean }) {
  if (!value) return <span className="class-badge class-none">—</span>;
  return (
    <span className={`class-badge class-${value.toLowerCase()} ${large ? "class-badge-lg" : ""}`}>
      {CLASS_LABELS[value] ?? value}
    </span>
  );
}

const VERDICTS: Record<string, { label: string; tone: string }> = {
  mdsW: { label: "Dispositif médical", tone: "dm" },
  accessory: { label: "Accessoire", tone: "dm" },
  driving: { label: "Logiciel de pilotage", tone: "dm" },
  enabling: { label: "Nécessaire au DM", tone: "support" },
  not_mdsw: { label: "Hors périmètre", tone: "out" },
  ivd: { label: "Diagnostic in vitro", tone: "out" },
  undetermined: { label: "À qualifier", tone: "warn" },
  partly_mdsw: { label: "Périmètre partiel", tone: "dm" },
  not_mdsW: { label: "Hors champ", tone: "out" },
};

export function ClassificationBadge({
  value,
  undetermined = false,
  large = false,
}: {
  value: string | null | undefined;
  undetermined?: boolean;
  large?: boolean;
}) {
  if (!value && undetermined) {
    return <span className={`verdict verdict-warn ${large ? "class-badge-lg" : ""}`}>À qualifier</span>;
  }
  return <ClassBadge value={value} large={large} />;
}

export function VerdictBadge({ value }: { value: string }) {
  const item = VERDICTS[value] ?? { label: value, tone: "out" };
  return <span className={`verdict verdict-${item.tone}`}>{item.label}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`status status-${status === "finalized" ? "done" : "draft"}`}>
      {status === "finalized" ? "Finalisé" : "Brouillon"}
    </span>
  );
}

export function PageHead({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1>{title}</h1>
        {description ? <p className="page-desc">{description}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </div>
  );
}

export function Notice({
  tone = "info",
  children,
}: {
  tone?: "info" | "success" | "error" | "warning";
  children: ReactNode;
}) {
  return <div className={`notice notice-${tone}`}>{children}</div>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      {children ? <div className="empty-body">{children}</div> : null}
    </div>
  );
}

export function SourceChips({ ids }: { ids: string[] }) {
  const unique = [...new Set(ids)];
  return (
    <span className="source-chips">
      {unique.map((id) => {
        const source = getSource(id);
        return (
          <span key={id} className="source-chip" title={source.label}>
            {source.reference}
          </span>
        );
      })}
    </span>
  );
}

export function SourceList({ ids, heading }: { ids: string[]; heading?: string }) {
  const unique = [...new Set(ids)].map(getSource);
  return (
    <div className="source-block">
      {heading ? <p className="eyebrow">{heading}</p> : null}
      <ol className="source-list">
        {unique.map((source) => (
          <li key={source.id} id={`source-${source.id}`} className="source-item">
            <div className="source-head">
              <span className="source-ref">{source.reference}</span>
              <span className="source-kind">{source.kind}</span>
            </div>
            <p className="source-label">{source.label}</p>
            {source.quote ? <blockquote className="source-quote">{source.quote}</blockquote> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <p className={`disclaimer ${compact ? "disclaimer-compact" : ""}`}>
      <strong>Outil pédagogique, sans valeur réglementaire.</strong> Les résultats constituent une aide
      au raisonnement et ne remplacent ni l'analyse du fabricant, ni l'avis d'un organisme notifié.
    </p>
  );
}
