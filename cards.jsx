/* ---------- Cards / blocs réutilisables ---------- */

function KPI({ label, tag, value, unit, delta, deltaDir, note, spark, sparkColor, sparkFill }) {
  const { Spark } = window.Charts;
  return (
    <div className="card kpi">
      <div className="kpi-label">
        {label}{tag && <span className="tag">{tag}</span>}
      </div>
      <div className="kpi-value mono">
        {value}
        {unit && <span className="unit">{unit}</span>}
      </div>
      <div className="kpi-foot">
        <span className={"delta " + (deltaDir === "up" ? "up" : "down")}>
          <span className="arr">{deltaDir === "up" ? "▲" : "▼"}</span>{delta}
        </span>
        <span className="note">{note}</span>
      </div>
      {spark && (
        <div className="spark">
          <Spark values={spark} color={sparkColor || "oklch(0.55 0.13 145)"} fill={sparkFill} />
        </div>
      )}
    </div>
  );
}

function CardShell({ title, right, children, className = "" }) {
  return (
    <div className={"card chart-card " + className}>
      <div className="card-head">
        <div><h3>{title}</h3></div>
        {right && <div className="card-actions">{right}</div>}
      </div>
      {children}
    </div>
  );
}

function TopBar({ range, setRange, dark, onToggleDark, onAddProduct, onExport, onImportFile }) {
  const opts = ["7j", "30j", "90j", "1 an", "Tout"];
  const importRef = React.useRef(null);
  return (
    <div className="topbar">
      <div className="brand">
        <div className="brand-mark">R</div>
        <div className="brand-name">Reventes<span> — tableau de bord</span></div>
      </div>
      <div className="topbar-spacer" />
      <div className="range">
        {opts.map(o => (
          <button key={o} className={range === o ? "on" : ""} onClick={() => setRange(o)}>{o}</button>
        ))}
      </div>
      <input ref={importRef} type="file" accept=".json" style={{display:"none"}}
             onChange={e => { if (e.target.files[0]) onImportFile(e.target.files[0]); e.target.value = ""; }} />
      <button className="icon-btn" onClick={() => importRef.current.click()} aria-label="Importer JSON" title="Importer données JSON">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
      </button>
      <button className="icon-btn" onClick={onExport} aria-label="Exporter JSON" title="Exporter données JSON">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
      </button>
      <button className="icon-btn" onClick={onToggleDark} aria-label="Changer de thème" title={dark ? "Mode clair" : "Mode sombre"}>
        {dark
          ? (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>)
          : (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>)
        }
      </button>
      <button className="btn" onClick={onAddProduct}>
        <span className="plus">+</span> Ajouter un produit
      </button>
    </div>
  );
}

/* ---- badge helper ---- */
function StateBadge({ state }) {
  if (state === "sold")      return <span className="badge sold"><span className="d" />Vendu</span>;
  if (state === "lost")      return <span className="badge lost"><span className="d" />Perte</span>;
  if (state === "ret")       return <span className="badge ret"><span className="d" />Retour</span>;
  if (state === "cancelled") return <span className="badge ret"><span className="d" />Annulée</span>;
  return <span className="badge live"><span className="d" />En vente</span>;
}

/* ---- sort arrow ---- */
function SortArrow({ col, sort }) {
  if (sort.col !== col) return <span className="sort-arrow neutral">↕</span>;
  return <span className="sort-arrow active">{sort.dir === "asc" ? "▲" : "▼"}</span>;
}

const STATUS_OPTS = [
  { v: "all",       label: "Tous" },
  { v: "live",      label: "En vente" },
  { v: "sold",      label: "Vendus" },
  { v: "lost",      label: "Pertes" },
  { v: "ret",       label: "Retours" },
  { v: "cancelled", label: "Annulées" },
];

function TransactionsTable({ rows, pageSize = 8, onRowClick }) {
  const [search, setSearch]       = React.useState("");
  const [statusFilter, setStatus] = React.useState("all");
  const [catFilter, setCat]       = React.useState("all");
  const [sort, setSort]           = React.useState({ col: null, dir: "asc" });
  const [page, setPage]           = React.useState(0);

  const allCats = React.useMemo(
    () => ["all", ...Array.from(new Set(rows.map(r => r.cat))).sort()],
    [rows]
  );

  const filtered = React.useMemo(() => {
    let out = rows;
    if (statusFilter !== "all") out = out.filter(r => r.state === statusFilter);
    if (catFilter    !== "all") out = out.filter(r => r.cat   === catFilter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      out = out.filter(r =>
        r.item.toLowerCase().includes(q) ||
        r.cat.toLowerCase().includes(q)  ||
        r.id.toLowerCase().includes(q)
      );
    }
    return out;
  }, [rows, statusFilter, catFilter, search]);

  const sorted = React.useMemo(() => {
    if (!sort.col) return filtered;
    return [...filtered].sort((a, b) => {
      let va, vb;
      if (sort.col === "net") {
        va = a.state !== "live" ? a.sell - a.buy - window.DATA.totalFees(a) : -Infinity;
        vb = b.state !== "live" ? b.sell - b.buy - window.DATA.totalFees(b) : -Infinity;
      } else if (sort.col === "roi") {
        va = (a.state !== "live" && a.buy > 0) ? (a.sell - a.buy - window.DATA.totalFees(a)) / a.buy : -Infinity;
        vb = (b.state !== "live" && b.buy > 0) ? (b.sell - b.buy - window.DATA.totalFees(b)) / b.buy : -Infinity;
      } else {
        va = a[sort.col]; vb = b[sort.col];
        if (typeof va === "string") { va = va.toLowerCase(); vb = vb.toLowerCase(); }
      }
      if (va < vb) return sort.dir === "asc" ? -1 : 1;
      if (va > vb) return sort.dir === "asc" ?  1 : -1;
      return 0;
    });
  }, [filtered, sort]);

  React.useEffect(() => { setPage(0); }, [search, statusFilter, catFilter, sort]);
  React.useEffect(() => {
    const maxPage = Math.max(0, Math.ceil(sorted.length / pageSize) - 1);
    if (page > maxPage) setPage(maxPage);
  }, [sorted.length, pageSize, page]);

  const total = sorted.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const cur   = Math.min(page, pages - 1);
  const start = cur * pageSize;
  const end   = Math.min(start + pageSize, total);
  const slice = sorted.slice(start, end);

  function toggleSort(col) {
    setSort(prev => ({
      col,
      dir: prev.col === col && prev.dir === "asc" ? "desc" : "asc",
    }));
  }

  function Th({ col, className, children }) {
    return (
      <th className={"sortable" + (className ? " " + className : "")} onClick={() => toggleSort(col)}>
        {children}<SortArrow col={col} sort={sort} />
      </th>
    );
  }

  const pageList = [];
  for (let i = 0; i < pages; i++) {
    if (i === 0 || i === pages - 1 || Math.abs(i - cur) <= 1) pageList.push(i);
    else if (pageList[pageList.length - 1] !== "…") pageList.push("…");
  }

  return (
    <React.Fragment>
      {/* ---- Toolbar recherche + filtres ---- */}
      <div className="tx-toolbar">
        <div className="tx-search-wrap">
          <svg className="tx-search-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <circle cx="6.5" cy="6.5" r="4.5"/><path d="M10.5 10.5L14 14"/>
          </svg>
          <input
            className="tx-search"
            type="text"
            placeholder="Rechercher un article, catégorie, référence…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button className="tx-search-clear" onClick={() => setSearch("")} aria-label="Effacer">✕</button>
          )}
        </div>

        <div className="tx-filters">
          {STATUS_OPTS.map(o => (
            <button
              key={o.v}
              className={"chip" + (statusFilter === o.v ? " on" : "")}
              style={{height: 30, padding: "0 11px", fontSize: 11.5}}
              onClick={() => setStatus(o.v)}
            >
              {o.label}
            </button>
          ))}
        </div>

        <select className="tx-cat-select" value={catFilter} onChange={e => setCat(e.target.value)}>
          {allCats.map(c => (
            <option key={c} value={c}>{c === "all" ? "Toutes catégories" : c}</option>
          ))}
        </select>
      </div>

      {/* ---- Table ---- */}
      <div className="scroll-x">
        <table className="tx">
          <thead>
            <tr>
              <Th col="item">Article</Th>
              <Th col="cat">Catégorie</Th>
              <Th col="state">État</Th>
              <Th col="buy"  className="num">Achat</Th>
              <Th col="sell" className="num">Vente</Th>
              <Th col="fees_prot" className="num">Protection</Th>
              <Th col="fees_ship" className="num">Port</Th>
              <Th col="net"  className="num">Profit net</Th>
              <Th col="roi"  className="num">ROI</Th>
              <Th col="days" className="num">Délai</Th>
            </tr>
          </thead>
          <tbody>
            {slice.length === 0 && (
              <tr>
                <td colSpan={10} style={{textAlign: "center", padding: "28px 0", color: "var(--ink-3)"}}>
                  Aucun résultat
                </td>
              </tr>
            )}
            {slice.map(r => {
              if (r.state === "live") {
                const ask       = r.sell || 0;
                const potential = +(ask - r.buy - (r.fees || 0)).toFixed(2);
                const liveDays  = r.listedAt
                  ? Math.floor((Date.now() - new Date(r.listedAt)) / 86400000)
                  : r.days || 0;
                return (
                  <tr key={r.id} className="tx-row-clickable" onClick={() => onRowClick && onRowClick(r)}>
                    <td className="item">
                      {r.photo ? <img src={r.photo} className="thumb-img" alt="" /> : <span className={"thumb " + (r.th || "a")} />}
                      <span>
                        <div className="item-name">{r.item}</div>
                        <div className="item-meta mono">#{String(r.id).padStart(4, '0')} · {r.date}</div>
                      </span>
                    </td>
                    <td>{r.cat}</td>
                    <td><StateBadge state="live" /></td>
                    <td className="num mono">{r.buy.toFixed(2)}€</td>
                    <td className="num mono">{ask ? ask.toFixed(2) + "€" : <span className="muted">—</span>}</td>
                    <td className="num mono muted">—</td>
                    <td className="num mono muted">—</td>
                    <td className="num mono muted">
                      {ask ? <span title="Profit potentiel">~{potential >= 0 ? "+" : ""}{potential.toFixed(2)}€</span> : "—"}
                    </td>
                    <td className="num mono muted">—</td>
                    <td className="num mono">{liveDays} j</td>
                  </tr>
                );
              }
              const fees  = window.DATA.rowFees(r);
              const net   = +(r.sell - r.buy - fees.prot - fees.ship).toFixed(2);
              const roi   = ((net / r.buy) * 100).toFixed(0);
              return (
                <tr key={r.id} className="tx-row-clickable" onClick={() => onRowClick && onRowClick(r)}>
                  <td className="item">
                    {r.photo ? <img src={r.photo} className="thumb-img" alt="" /> : <span className={"thumb " + (r.th || "a")} />}
                    <span>
                      <div className="item-name">{r.item}</div>
                      <div className="item-meta mono">
                        #{String(r.id).padStart(4, '0')} · {r.date}
                        {r.state === "cancelled" && r.cancel_reason && <span style={{color: "var(--warn)", marginLeft: 4}}>· {r.cancel_reason}</span>}
                      </div>
                    </span>
                  </td>
                  <td>{r.cat}</td>
                  <td><StateBadge state={r.state} /></td>
                  <td className="num mono">{r.buy.toFixed(2)}€</td>
                  <td className="num mono">{r.sell.toFixed(2)}€</td>
                  <td className="num mono">{fees.prot.toFixed(2)}€</td>
                  <td className="num mono">{fees.ship > 0 ? fees.ship.toFixed(2) + "€" : <span className="muted">—</span>}</td>
                  <td className="num mono" style={{color: net >= 0 ? "var(--accent-ink)" : "var(--warn-ink)", fontWeight: 600}}>
                    {net >= 0 ? "+" : ""}{net.toFixed(2)}€
                  </td>
                  <td className="num mono" style={{color: net >= 0 ? "var(--ink)" : "var(--warn-ink)"}}>
                    {net >= 0 ? "+" : ""}{roi}%
                  </td>
                  <td className="num mono">{r.days} j</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ---- Pagination ---- */}
      <div className="pagination">
        <div className="pagination-meta mono">
          {total === 0 ? "Aucun résultat" : `${start + 1}–${end} sur ${total}`}
        </div>
        <div className="pagination-ctrls">
          <button className="page-btn" disabled={cur === 0} onClick={() => setPage(cur - 1)} aria-label="Précédent">
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M6.5 2L3 5l3.5 3"/></svg>
          </button>
          {pageList.map((n, i) =>
            n === "…"
              ? <span key={"e" + i} className="page-ellipsis">…</span>
              : <button key={n} className={"page-btn" + (n === cur ? " on" : "")} onClick={() => setPage(n)}>{n + 1}</button>
          )}
          <button className="page-btn" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} aria-label="Suivant">
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 2L7 5l-3.5 3"/></svg>
          </button>
        </div>
      </div>
    </React.Fragment>
  );
}

function Inventory({ rows }) {
  function age(days) {
    if (days < 7)  return ["on1"];
    if (days < 14) return ["on1","on2"];
    if (days < 21) return ["on1","on2","on3"];
    if (days < 30) return ["on1","on2","on3","warn"];
    return ["on1","on2","on3","warn","bad"];
  }
  return (
    <div>
      {rows.map((r, i) => {
        const margin = ((r.ask - r.buy) / r.buy * 100).toFixed(0);
        const a = age(r.age);
        return (
          <div className="inv-row" key={i}>
            <div>
              <div className="name">{r.name}</div>
              <div className="meta">{r.cat} · acheté {r.buy.toFixed(2)}€ → demandé {r.ask.toFixed(2)}€ <span className="mono" style={{color: "oklch(0.42 0.13 145)"}}>(+{margin}%)</span></div>
            </div>
            <div style={{textAlign: "right"}}>
              <div className="aging">
                {[0,1,2,3,4].map(k => <i key={k} className={a[k] || ""} />)}
              </div>
              <div className="meta mono" style={{marginTop: 4}}>en ligne · {r.age} j</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

window.Cards = { KPI, CardShell, TopBar, TransactionsTable, Inventory };
