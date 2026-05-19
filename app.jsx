/* ---------- App ---------- */
const { useState, useEffect, useMemo } = React;
const { TweaksPanel, useTweaks, TweakSection, TweakRadio, TweakToggle, TweakColor } = window;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accent": "#2F7A4D",
  "density": "Confortable",
  "showHeatmap": true,
  "theme": "Clair"
}/*EDITMODE-END*/;

const TWEAKS_STORAGE_KEY = "vinted-tweaks";

function loadTweaks() {
  try {
    const saved = localStorage.getItem(TWEAKS_STORAGE_KEY);
    return saved ? { ...TWEAK_DEFAULTS, ...JSON.parse(saved) } : TWEAK_DEFAULTS;
  } catch { return TWEAK_DEFAULTS; }
}

function App() {
  const [range, setRange] = useState("90j");
  const [t, setTweak] = useTweaks(loadTweaks);

  useEffect(() => {
    try { localStorage.setItem(TWEAKS_STORAGE_KEY, JSON.stringify(t)); } catch {}
  }, [t]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [toast, setToast] = useState(null);
  const [allRows, setAllRows] = useState([]);
  const [customCategories, setCustomCategories] = useState([]);

  useEffect(() => {
    Promise.all([
      fetch("/rows").then(r => r.json()),
      fetch("/customCategories").then(r => r.json()),
    ]).then(([rows, cats]) => {
      setAllRows(rows);
      setCustomCategories(cats.map(c => c.name));
    }).catch(() => {
      console.error("Impossible de joindre json-server sur le port 3000.");
    });
  }, []);

  const dark = t.theme === "Sombre";
  function toggleDark() { setTweak("theme", dark ? "Clair" : "Sombre"); }

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    if (!t.accent) return;
    document.documentElement.style.setProperty("--accent", t.accent);
  }, [t.accent]);

  const { rowFees, computeSeries, computeCategories, computeHeat } = window.DATA;
  const { ProfitChart, Donut, ROIBars, Heatmap } = window.Charts;
  const { KPI, CardShell, TopBar, TransactionsTable } = window.Cards;
  const { AddProductDrawer, EditProductDrawer, DEFAULT_CATS } = window.Drawers;

  const allCats = [...DEFAULT_CATS, ...customCategories];
  const Toast = window.Toast;

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  }

  function handleAddCategory(name) {
    const trimmed = name.trim();
    if (!trimmed || allCats.includes(trimmed)) return;
    fetch("/customCategories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: trimmed }),
    }).then(() => setCustomCategories(prev => [...prev, trimmed]));
  }

  function exportData() {
    const payload = {
      exportedAt: new Date().toISOString(),
      customCategories,
      rows: allRows,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reventes-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Données exportées en JSON");
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = async e => {
      try {
        const data = JSON.parse(e.target.result);
        if (!Array.isArray(data.rows)) { showToast("Erreur : fichier JSON invalide"); return; }

        const existing = await fetch("/rows").then(r => r.json());
        await Promise.all(existing.map(r => fetch(`/rows/${r.id}`, { method: "DELETE" })));
        const { id: _d, ...rest } = {}; // eslint-disable-line
        const newRows = await Promise.all(
          data.rows.map(({ id: _id, ...row }) =>
            fetch("/rows", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(row),
            }).then(r => r.json())
          )
        );
        setAllRows(newRows);

        if (Array.isArray(data.customCategories) && data.customCategories.length > 0) {
          const existingCats = await fetch("/customCategories").then(r => r.json());
          await Promise.all(existingCats.map(c => fetch(`/customCategories/${c.id}`, { method: "DELETE" })));
          await Promise.all(data.customCategories.map(name =>
            fetch("/customCategories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) })
          ));
          setCustomCategories(data.customCategories);
        }
        showToast("Importé depuis " + file.name);
      } catch (_) {
        showToast("Erreur : fichier JSON invalide");
      }
    };
    reader.readAsText(file);
  }

  function handleAdd(row) {
    fetch("/rows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(row),
    })
      .then(r => r.json())
      .then(saved => {
        setAllRows(prev => [saved, ...prev]);
        showToast("Mis en vente : " + saved.item);
      });
  }

  function handleDelete(id) {
    fetch(`/rows/${id}`, { method: "DELETE" }).then(() => {
      setAllRows(prev => prev.filter(r => r.id !== id));
      showToast("Produit supprimé");
    });
  }

  function handleEdit(updatedRow) {
    fetch(`/rows/${updatedRow.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedRow),
    })
      .then(r => r.json())
      .then(saved => {
        setAllRows(prev => prev.map(r => r.id === saved.id ? saved : r));
        showToast("Modifié : " + saved.item);
      });
  }

  const filteredRows = useMemo(() => {
    if (range === "Tout") return allRows;
    const days = { "7j": 7, "30j": 30, "90j": 90, "1 an": 365 }[range];
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return allRows.filter(r => r.listedAt && new Date(r.listedAt) >= cutoff);
  }, [allRows, range]);

  const soldRows      = useMemo(() => filteredRows.filter(r => r.state === "sold"),      [filteredRows]);
  const liveRows      = useMemo(() => filteredRows.filter(r => r.state === "live"),      [filteredRows]);
  const lostRows      = useMemo(() => filteredRows.filter(r => r.state === "lost"),      [filteredRows]);
  const cancelledRows = useMemo(() => filteredRows.filter(r => r.state === "cancelled"), [filteredRows]);

  const series     = useMemo(() => computeSeries(soldRows),      [soldRows]);
  const categories = useMemo(() => computeCategories(soldRows),  [soldRows]);
  const heat       = useMemo(() => computeHeat(filteredRows),    [filteredRows]);

  const totalRev    = soldRows.reduce((s, r) => s + (r.sell || 0), 0);
  const totalCost   = soldRows.reduce((s, r) => s + (r.buy  || 0), 0);
  const totalProt   = soldRows.reduce((s, r) => s + rowFees(r).prot, 0);
  const totalShip   = soldRows.reduce((s, r) => s + rowFees(r).ship, 0);
  const totalProfit = totalRev - totalCost - totalProt - totalShip;
  const itemsSold   = soldRows.length;
  const avgTicket   = itemsSold > 0 ? totalRev / itemsSold : 0;
  const roiAvg      = totalCost > 0 ? Math.round((totalProfit / totalCost) * 100) : 0;

  const profitSpark     = series.length > 1 ? series.map(s => s.profit)     : [0, 0];
  const weekProfitSpark = series.length > 1 ? series.map(s => s.weekProfit) : [0, 0];
  const revSpark        = series.length > 1 ? series.map(s => s.revenue)    : [0, 0];

  const avgProt   = itemsSold > 0 ? totalProt / itemsSold : 0;
  const avgShip   = itemsSold > 0 ? totalShip / itemsSold : 0;
  const protSpark = soldRows.slice(-11).map(r => rowFees(r).prot);
  const shipSpark = soldRows.slice(-11).map(r => rowFees(r).ship);

  const soldCount      = soldRows.length;
  const liveCount      = liveRows.length;
  const lostCount      = lostRows.length;
  const cancelledCount = cancelledRows.length;

  const soldRowsWithDays = soldRows.filter(r => r.days > 0);
  const avgSellDays = soldRowsWithDays.length > 0
    ? Math.round(soldRowsWithDays.reduce((s, r) => s + r.days, 0) / soldRowsWithDays.length)
    : 0;

  return (
    <React.Fragment>
      <TopBar
        range={range} setRange={setRange}
        dark={dark} onToggleDark={toggleDark}
        onAddProduct={() => setDrawerOpen(true)}
        onExport={exportData}
        onImportFile={importData}
      />

      {/* KPIs */}
      <div className="section-title">
        <h2>Résumé · toutes les ventes</h2>
      </div>
      <div className="grid kpis">
        <KPI label="Chiffre d'affaires" value={totalRev.toLocaleString("fr-FR")} unit="€"
             note={itemsSold + " vente" + (itemsSold !== 1 ? "s" : "")}
             spark={revSpark} sparkColor="var(--ink)" sparkFill />
        <KPI label="Profit net" tag="net"
             value={(totalProfit >= 0 ? "+" : "") + Math.round(totalProfit).toLocaleString("fr-FR")} unit="€"
             note="après frais & port"
             spark={profitSpark} sparkColor="var(--accent)" sparkFill />
        <KPI label="ROI moyen" value={roiAvg} unit="%"
             note="marge / coût d'achat"
             spark={categories.length > 1 ? categories.map(c => c.roi) : categories.length === 1 ? [0, categories[0].roi] : [0, 0]} sparkColor="var(--accent)" />
        <KPI label="Articles vendus" value={itemsSold}
             note={itemsSold > 0 ? "panier moyen " + avgTicket.toFixed(0) + "€" : "aucune vente"}
             spark={weekProfitSpark} sparkColor="var(--ink-2)" />
      </div>

      {/* KPIs Frais */}
      <div className="section-title">
        <h2>Frais · articles vendus</h2>
        <span className="hint">protection acheteur Vinted + livraison</span>
      </div>
      <div className="grid fees-kpis">
        <KPI label="Protection acheteur" tag="payé par l'acheteur"
             value={totalProt.toFixed(2)} unit="€"
             delta="+2,1%" deltaDir="down" note={"moy. " + avgProt.toFixed(2) + "€ / vente"}
             spark={protSpark.length > 1 ? protSpark : protSpark.length === 1 ? [0, protSpark[0]] : [1,1,1,1,1,1,1,1,1,1,1]}
             sparkColor="var(--warn)" />
        <KPI label="Frais de livraison" tag="colissimo / mondial relay"
             value={totalShip.toFixed(2)} unit="€"
             delta="+1,4%" deltaDir="down" note={"moy. " + avgShip.toFixed(2) + "€ / vente"}
             spark={shipSpark.length > 1 ? shipSpark : shipSpark.length === 1 ? [0, shipSpark[0]] : [1,1,1,1,1,1,1,1,1,1,1]}
             sparkColor="var(--cool)" />
      </div>

      {/* Transactions */}
      <div className="section-title">
        <h2>Transactions</h2>
        <span className="hint">cliquer une ligne pour modifier</span>
      </div>
      <div className="card chart-card" style={{padding: "8px 18px 12px"}}>
        <TransactionsTable rows={filteredRows} onRowClick={row => setEditingRow(row)} />
      </div>

      {/* Main row */}
      <div className="section-title">
        <h2>Performance dans le temps</h2>
        <span className="hint">profit cumulé · revenu · coût d'achat</span>
      </div>
      <div className="grid row-2">
        <CardShell
          title="Profit cumulé"
          right={<>
            <span className="on">Semaine</span>
            <span>Mois</span>
            <span>Trim.</span>
          </>}
        >
          <div className="sub" style={{marginBottom: 8}}>
            <span className="chart-legend">
              <span><i style={{background: "var(--accent)"}} />Profit net</span>
              <span><i style={{background: "var(--warn)", opacity: 0.7}} />Coût d'achat</span>
              <span><i style={{background: "var(--ink-4)"}} />Revenu brut</span>
            </span>
          </div>
          <div className="chart-host">
            {series.length > 1
              ? <ProfitChart data={series} height={280} />
              : <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:280,color:"var(--ink-3)",fontSize:13}}>Aucune vente enregistrée</div>
            }
          </div>
        </CardShell>

        <CardShell title="Statuts des articles" right={<><span className="on">90j</span></>}>
          <div className="donut-wrap" style={{marginTop: 4}}>
            <Donut size={150} slices={[
              { value: soldCount,      color: "var(--accent)" },
              { value: liveCount,      color: "oklch(0.72 0.12 75)" },
              { value: lostCount,      color: "var(--warn)" },
              { value: cancelledCount, color: "var(--cool)" },
            ]} />
            <div className="donut-legend">
              <div className="ll"><span><i style={{background:"var(--accent)"}} />Vendus</span><span className="mono">{soldCount}</span></div>
              <div className="ll"><span><i style={{background:"oklch(0.72 0.12 75)"}} />En vente</span><span className="mono">{liveCount}</span></div>
              <div className="ll"><span><i style={{background:"var(--warn)"}} />Perte / cassé</span><span className="mono">{lostCount}</span></div>
              <div className="ll"><span><i style={{background:"var(--cool)"}} />Annulées</span><span className="mono">{cancelledCount}</span></div>
            </div>
          </div>

          <div style={{marginTop: 22, paddingTop: 16, borderTop: "1px dashed var(--line-2)"}}>
            <div className="card-title" style={{marginBottom: 10}}>Délai moyen de vente</div>
            <div style={{display: "flex", justifyContent: "space-between", alignItems: "baseline"}}>
              <div className="mono" style={{fontSize: 28, fontWeight: 500}}>{avgSellDays}<span style={{fontSize: 14, color: "var(--ink-3)", marginLeft: 4}}>jours</span></div>
              <span className="hint">sur {soldRowsWithDays.length} ventes</span>
            </div>
          </div>

          {cancelledCount > 0 && (
            <div style={{marginTop: 22, paddingTop: 16, borderTop: "1px dashed var(--line-2)"}}>
              <div className="card-title" style={{marginBottom: 10}}>Raisons d'annulation</div>
              {Object.entries(
                cancelledRows.reduce((acc, r) => {
                  const key = r.cancel_reason || "Non précisée";
                  acc[key] = (acc[key] || 0) + 1;
                  return acc;
                }, {})
              ).sort((a, b) => b[1] - a[1]).map(([reason, count]) => (
                <div key={reason} style={{display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6}}>
                  <span style={{fontSize: 12, color: "var(--ink-2)"}}>{reason}</span>
                  <span className="mono" style={{fontSize: 12, color: "var(--ink-3)"}}>{count}</span>
                </div>
              ))}
            </div>
          )}
        </CardShell>
      </div>

      {/* ROI + Heatmap row */}
      <div className="section-title">
        <h2>Par catégorie & saisonnalité</h2>
      </div>
      <div className="grid row-2b">
        <CardShell
          title="ROI par catégorie"
          right={<><span className="on">ROI</span><span>Volume</span><span>Profit</span></>}
        >
          <div className="sub" style={{marginBottom: 10}}>Marge nette rapportée au coût d'achat. Axe centré sur 0.</div>
          {categories.length > 0
            ? <ROIBars rows={categories.map(c => ({ name: c.name, roi: c.roi }))} />
            : <div style={{color:"var(--ink-3)",fontSize:13,padding:"24px 0"}}>Aucune vente enregistrée</div>
          }
        </CardShell>

        {t.showHeatmap && (
          <CardShell title="Saisonnalité des ventes">
            <div className="sub" style={{marginBottom: 14}}>Ventes par mois (colonnes) et par semaine (lignes S1–S4) — plus c'est foncé, plus tu as vendu.</div>
            <Heatmap matrix={heat} isDark={dark} />
            <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--ink-3)" }}>
              <span>Répartition mensuelle des ventes</span>
              <span className="mono">{soldRows.filter(r => r.listedAt).length} ventes tracées</span>
            </div>
          </CardShell>
        )}
      </div>

      <div className="foot">
        <span>Tableau de bord de revente Vinted · Projet réalisé par <a href="https://github.com/Terminev" target="_blank" rel="noreferrer">Terminev</a></span>
        <span className="mono">v0.4 · {new Date().toLocaleDateString("fr-FR")}</span>
      </div>

      <AddProductDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} onSubmit={handleAdd}
                        cats={allCats} onAddCategory={handleAddCategory} />
      <EditProductDrawer open={!!editingRow} row={editingRow} onClose={() => setEditingRow(null)} onSubmit={handleEdit}
                         onDelete={id => { handleDelete(id); setEditingRow(null); }}
                         cats={allCats} onAddCategory={handleAddCategory} />
      <Toast show={!!toast} label={toast || ""} />

      <TweaksPanel title="Tweaks">
        <TweakSection title="Thème">
          <TweakRadio
            label="Apparence"
            value={t.theme}
            options={["Clair", "Sombre"]}
            onChange={v => setTweak("theme", v)}
          />
          <TweakColor
            label="Accent (gains)"
            value={t.accent}
            options={["#2F7A4D", "#1F6FB5", "#A6552A", "#5B4FB8"]}
            onChange={v => setTweak("accent", v)}
          />
        </TweakSection>
        <TweakSection title="Blocs">
          <TweakToggle label="Saisonnalité (heatmap)" value={t.showHeatmap}
                       onChange={v => setTweak("showHeatmap", v)} />
        </TweakSection>
      </TweaksPanel>
    </React.Fragment>
  );
}

ReactDOM.createRoot(document.getElementById("app")).render(<App />);
