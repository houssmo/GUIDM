import { PageHead, SourceChips, SourceList } from "@/components/ui";
import { RULE_ENTRIES } from "@/lib/library";
import { SOURCES } from "@/lib/engine";
import { formatDate } from "@/lib/format";

const CATEGORIES = ["Qualification", "Règles d'application", "Classification", "Conséquences", "Zones grises"] as const;

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim().toLowerCase();

  const entries = RULE_ENTRIES.filter((entry) => {
    if (!query) return true;
    const haystack = [
      entry.title,
      entry.summary,
      entry.category,
      ...(entry.points ?? []),
      ...entry.sourceIds.map((id) => {
        const source = SOURCES[id];
        return source ? `${source.reference} ${source.label}` : id;
      }),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });

  const sourceCount = Object.keys(SOURCES).length;

  return (
    <div>
      <PageHead
        eyebrow="Fondements"
        title="Bibliothèque réglementaire"
        description="Les règles appliquées par GUIDM, leur portée et les textes qui les fondent. Chaque entrée renvoie aux extraits cités dans les rapports."
        actions={
          <form className="search-form" action="/app/bibliotheque">
            <input
              className="input"
              type="search"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Rechercher une règle, un texte…"
              aria-label="Rechercher"
            />
            <button className="btn btn-ghost" type="submit">
              Chercher
            </button>
          </form>
        }
      />

      <div className="library-meta">
        <span>
          {entries.length} entrée{entries.length > 1 ? "s" : ""} sur {RULE_ENTRIES.length}
        </span>
        <span className="muted">{sourceCount} sources indexées</span>
        {query ? <span className="muted">Recherche : « {q} »</span> : null}
      </div>

      {entries.length === 0 ? (
        <div className="panel empty">
          <p className="empty-title">Aucun résultat.</p>
          <p className="empty-body">Essayez « règle 11 », « module » ou « organisme notifié ».</p>
        </div>
      ) : null}

      {CATEGORIES.map((category) => {
        const items = entries.filter((entry) => entry.category === category);
        if (items.length === 0) return null;
        return (
          <section className="library-section" key={category}>
            <div className="library-category-head">
              <p className="eyebrow">{category}</p>
              <span className="count">{items.length}</span>
            </div>
            <div className="library-list">
              {items.map((entry, index) => (
                <details className="library-entry" key={entry.id} open={index === 0 && items.length <= 4}>
                  <summary>
                    <span className="library-entry-title">{entry.title}</span>
                    <span className="library-entry-cat">{entry.sourceIds.length} source{entry.sourceIds.length > 1 ? "s" : ""}</span>
                  </summary>
                  <div className="library-entry-body">
                    <p>{entry.summary}</p>
                    {entry.points && entry.points.length > 0 ? (
                      <ul>
                        {entry.points.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    ) : null}
                    <SourceChips ids={entry.sourceIds} />
                    <SourceList ids={entry.sourceIds} />
                  </div>
                </details>
              ))}
            </div>
          </section>
        );
      })}

      <section className="panel library-foot">
        <div>
          <p className="eyebrow">Version des textes</p>
          <h2>Références utilisées</h2>
          <p className="muted">
            Règlement (UE) 2017/745, MDCG 2019-11 rév.1 (juin 2025), MDCG 2021-24, MDCG 2019-16
            rév.1, MDCG 2023-4, règlement (UE) 2024/1689, normes IEC 62304, ISO 14971 et IEC 62366-1.
          </p>
        </div>
        <div>
          <p className="eyebrow">Dernière revue</p>
          <p className="library-date">{formatDate(new Date().toISOString())}</p>
          <p className="muted">
            Les textes évoluent. Vérifiez la version en vigueur avant tout dépôt de dossier.
          </p>
        </div>
      </section>
    </div>
  );
}
