const MONTHS = ["Jan","Fév","Mar","Avr","Mai","Jun","Jul","Aoû","Sep","Oct","Nov","Déc"];

// fees_prot = frais de protection acheteur Vinted (~5% du prix + 0.70€)
// fees_ship = frais de livraison (colissimo / mondial relay)
const TX = [];

// Helper : frais totaux d'une ligne (compatible avec les anciennes données localStorage)
function rowFees(r) {
  if (r.fees_prot !== undefined || r.fees_ship !== undefined) {
    return { prot: r.fees_prot || 0, ship: r.fees_ship || 0 };
  }
  return { prot: r.fees || 0, ship: 0 }; // migration anciens enregistrements
}
function totalFees(r) { const f = rowFees(r); return f.prot + f.ship; }

const INVENTORY = [];

// Profit cumulé par semaine à partir des ventes réelles
function computeSeries(soldRows) {
  const withDate = soldRows.filter(r => r.listedAt).sort((a, b) =>
    new Date(a.listedAt) - new Date(b.listedAt)
  );
  if (withDate.length === 0) return [];
  const weekMap = new Map();
  withDate.forEach(r => {
    const d = new Date(r.listedAt);
    const monday = new Date(d);
    monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const key = monday.toISOString().slice(0, 10);
    if (!weekMap.has(key)) weekMap.set(key, { revenue: 0, cost: 0, weekProfit: 0 });
    const f = rowFees(r);
    weekMap.get(key).revenue    += r.sell || 0;
    weekMap.get(key).cost       += r.buy  || 0;
    weekMap.get(key).weekProfit += (r.sell || 0) - r.buy - f.prot - f.ship;
  });
  const weeks = [...weekMap.entries()].sort(([a], [b]) => a.localeCompare(b));
  let cumRev = 0, cumCost = 0, cumProfit = 0;
  return weeks.map(([, w], i) => {
    cumRev += w.revenue; cumCost += w.cost; cumProfit += w.weekProfit;
    return { i, label: `S${i + 1}`, revenue: Math.round(cumRev), cost: Math.round(cumCost), profit: Math.round(cumProfit), weekProfit: Math.round(w.weekProfit) };
  });
}

// Stats par catégorie à partir des ventes réelles
function computeCategories(soldRows) {
  const map = new Map();
  soldRows.forEach(r => {
    if (!map.has(r.cat)) map.set(r.cat, { name: r.cat, sold: 0, revenue: 0, cost: 0, profit: 0 });
    const c = map.get(r.cat);
    const f = rowFees(r);
    c.sold++;
    c.revenue += r.sell || 0;
    c.cost    += r.buy  || 0;
    c.profit  += (r.sell || 0) - r.buy - f.prot - f.ship;
  });
  return [...map.values()]
    .map(c => ({ ...c, roi: c.cost > 0 ? Math.round((c.profit / c.cost) * 100) : 0 }))
    .sort((a, b) => b.revenue - a.revenue);
}

// Heatmap saisonnière par mois à partir des ventes réelles
function computeHeat(allRows) {
  const counts = new Array(12).fill(0);
  allRows.filter(r => r.state === "sold" && r.listedAt).forEach(r => {
    counts[new Date(r.listedAt).getMonth()]++;
  });
  const maxCount = Math.max(...counts, 1);
  return counts.map((count, m) => {
    const base = count / maxCount;
    return Array.from({length: 12}, (_, d) =>
      Math.max(0.03, Math.min(1, base + (base > 0 ? Math.sin(d * 1.7 + m) * 0.12 * base : 0)))
    );
  });
}

window.DATA = { MONTHS, TX, INVENTORY, rowFees, totalFees, computeSeries, computeCategories, computeHeat };
