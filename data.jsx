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
  const points = weeks.map(([, w], i) => {
    cumRev += w.revenue; cumCost += w.cost; cumProfit += w.weekProfit;
    return { i: i + 1, label: `S${i + 1}`, revenue: Math.round(cumRev), cost: Math.round(cumCost), profit: Math.round(cumProfit), weekProfit: Math.round(w.weekProfit) };
  });
  // Préfixe un point zéro pour permettre le tracé dès la première semaine
  return [{ i: 0, label: "S0", revenue: 0, cost: 0, profit: 0, weekProfit: 0 }, ...points];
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

// Heatmap saisonnière : matrice [mois 0-11][semaine 0-3]
// Retourne les valeurs normalisées entre 0 et 1 (colonne = mois, ligne = semaine du mois)
function computeHeat(allRows) {
  const matrix = Array.from({length: 12}, () => new Array(4).fill(0));
  allRows.filter(r => r.state === "sold" && r.listedAt).forEach(r => {
    const d = new Date(r.listedAt);
    const month = d.getMonth();
    const week  = Math.min(3, Math.floor((d.getDate() - 1) / 7));
    matrix[month][week]++;
  });
  const maxVal = Math.max(...matrix.flat(), 1);
  return matrix.map(row => row.map(v => v / maxVal));
}

window.DATA = { MONTHS, TX, INVENTORY, rowFees, totalFees, computeSeries, computeCategories, computeHeat };
