import Link from "next/link";

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`brand ${light ? "brand-light" : ""}`} aria-label="GUIDM, accueil">
      <span className="brand-mark" aria-hidden="true">
        G
      </span>
      <span className="brand-text">
        <span className="brand-name">GUIDM</span>
        <span className="brand-sub">Guide du dispositif médical</span>
      </span>
    </Link>
  );
}
