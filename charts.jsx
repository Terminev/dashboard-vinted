/* ---------- Charts ---------- */

// Generic helpers
function buildPath(points) {
  if (!points.length) return "";
  return points.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
}

function ProfitChart({ data, height = 260 }) {
  const W = 760, H = height;
  const padL = 48, padR = 16, padT = 18, padB = 28;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xs = data.length;
  const maxRev = Math.max(...data.map(d => d.revenue)) * 1.08;
  const minProf = Math.min(0, ...data.map(d => d.profit));
  const maxAll = Math.max(maxRev, ...data.map(d => d.profit));

  const x = i => padL + (i / (xs - 1)) * innerW;
  const y = v => padT + innerH - ((v - minProf) / (maxAll - minProf)) * innerH;
  const y0 = y(0);

  const profitPts = data.map((d, i) => [x(i), y(d.profit)]);
  const revPts    = data.map((d, i) => [x(i), y(d.revenue)]);
  const costPts   = data.map((d, i) => [x(i), y(d.cost)]);

  const areaPath =
    `M${padL},${y0} ` +
    data.map((d, i) => `L${x(i).toFixed(1)},${y(d.profit).toFixed(1)}`).join(" ") +
    ` L${x(xs - 1)},${y0} Z`;

  // Axis ticks (5 lignes)
  const ticks = 5;
  const tickValues = Array.from({length: ticks + 1}, (_, i) => minProf + (i * (maxAll - minProf)) / ticks);

  // X tick every 4 weeks
  const xTicks = data.filter((_, i) => i % 4 === 0);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label="Profit cumulé">
      <defs>
        <linearGradient id="profitFill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%"  stopColor="var(--accent)" stopOpacity="0.18" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.0" />
        </linearGradient>
      </defs>

      {/* gridlines */}
      {tickValues.map((v, i) => (
        <g key={i}>
          <line x1={padL} x2={W - padR} y1={y(v)} y2={y(v)} stroke="var(--line-2)" strokeWidth="1" />
          <text x={padL - 8} y={y(v) + 3} fontSize="10" textAnchor="end"
                fill="var(--ink-3)" fontFamily="JetBrains Mono, monospace">
            {Math.round(v)}€
          </text>
        </g>
      ))}

      {/* zero line if relevant */}
      {minProf < 0 && (
        <line x1={padL} x2={W - padR} y1={y0} y2={y0} stroke="var(--ink-4)" strokeDasharray="2 3" />
      )}

      {/* revenue (background line) */}
      <path d={buildPath(revPts)} fill="none" stroke="var(--ink-4)" strokeWidth="1" strokeDasharray="3 4" />
      {/* cost line */}
      <path d={buildPath(costPts)} fill="none" stroke="var(--warn)" strokeWidth="1.2" opacity="0.7" />

      {/* profit area + line */}
      <path d={areaPath} fill="url(#profitFill)" />
      <path d={buildPath(profitPts)} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {/* end dot */}
      {(() => {
        const last = profitPts[profitPts.length - 1];
        return (
          <g>
            <circle cx={last[0]} cy={last[1]} r="6" fill="var(--bg)" stroke="var(--accent)" strokeWidth="2" />
            <text x={last[0] - 10} y={last[1] - 12} fontSize="11" textAnchor="end"
                  fill="var(--accent-ink)" fontFamily="JetBrains Mono, monospace" fontWeight="600">
              +{data[data.length - 1].profit}€
            </text>
          </g>
        );
      })()}

      {/* x labels */}
      {xTicks.map((d, i) => (
        <text key={i} x={x(d.i)} y={H - 10} fontSize="10" textAnchor="middle"
              fill="var(--ink-3)" fontFamily="JetBrains Mono, monospace">
            {d.label}
        </text>
      ))}
    </svg>
  );
}

/* Sparkline mini pour KPIs */
function Spark({ values, color = "var(--ink)", fill = false, height = 36 }) {
  const W = 200, H = height;
  const max = Math.max(...values), min = Math.min(...values);
  const y = v => H - 4 - ((v - min) / Math.max(0.0001, (max - min))) * (H - 10);
  const x = i => 2 + (i / (values.length - 1)) * (W - 4);
  const pts = values.map((v, i) => [x(i), y(v)]);
  const linePath = buildPath(pts);
  const areaPath = linePath + ` L${x(values.length - 1)},${H} L${x(0)},${H} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="none">
      {fill && <path d={areaPath} fill={color} opacity="0.10" />}
      <path d={linePath} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <circle cx={pts[pts.length-1][0]} cy={pts[pts.length-1][1]} r="2.5" fill={color} />
    </svg>
  );
}

/* Donut — répartition des états (vendus / en stock / retours / perdus) */
function Donut({ slices, size = 140 }) {
  const r = size / 2 - 6;
  const cx = size / 2, cy = size / 2;
  const total = slices.reduce((s, x) => s + x.value, 0);
  let a0 = -Math.PI / 2;
  const arcs = slices.map(s => {
    const a1 = a0 + (s.value / total) * Math.PI * 2;
    const large = (a1 - a0) > Math.PI ? 1 : 0;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const innerR = r - 16;
    const ix0 = cx + innerR * Math.cos(a1), iy0 = cy + innerR * Math.sin(a1);
    const ix1 = cx + innerR * Math.cos(a0), iy1 = cy + innerR * Math.sin(a0);
    const d = `M${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} L${ix0},${iy0} A${innerR},${innerR} 0 ${large} 0 ${ix1},${iy1} Z`;
    a0 = a1;
    return { d, color: s.color };
  });
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
      {arcs.map((a, i) => <path key={i} d={a.d} fill={a.color} />)}
      <text x={cx} y={cy - 2} textAnchor="middle" fontSize="20"
            fontFamily="JetBrains Mono, monospace" fontWeight="500" fill="var(--ink)">
        {total}
      </text>
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize="10" fill="var(--ink-3)"
            letterSpacing="0.06em">ARTICLES</text>
    </svg>
  );
}

/* Bars ROI signed */
function ROIBars({ rows }) {
  const max = Math.max(...rows.map(r => Math.abs(r.roi)));
  return (
    <div>
      {rows.map((r, i) => {
        const pct = Math.abs(r.roi) / max;
        const w = (pct * 100 * 0.5).toFixed(1); // half-axis
        const positive = r.roi >= 0;
        return (
          <div className="bar-row" key={i}>
            <div className="label">{r.name}</div>
            <div className="bar-track">
              <span className="bar-zero" />
              <span
                className={"bar-fill" + (positive ? "" : " neg")}
                style={positive
                  ? { left: "50%", width: `${w}%` }
                  : { left: `${50 - parseFloat(w)}%`, width: `${w}%` }}
              />
            </div>
            <div className={"val mono " + (positive ? "" : "warn")}>
              {positive ? "+" : ""}{r.roi}%
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* Heatmap calendar — colonnes = mois, lignes = semaines du mois */
function Heatmap({ matrix, isDark }) {
  const months   = ["Jan","Fév","Mar","Avr","Mai","Jun","Jul","Aoû","Sep","Oct","Nov","Déc"];
  const weekLabels = ["S1","S2","S3","S4"];
  const numRows  = matrix[0]?.length || 4;

  // Rendu : semaine-par-semaine en ligne, un mois par colonne
  const cells = Array.from({length: numRows}, (_, week) =>
    matrix.map((monthData, m) => {
      const v  = monthData[week] || 0;
      const a  = Math.max(0.05, v);
      const L  = isDark ? (0.2 + a * 0.55) : (0.96 - a * 0.40);
      const bg = `oklch(${L.toFixed(3)} ${(a * 0.14).toFixed(3)} 145)`;
      return <div key={`${m}-${week}`} className="cell" style={{ background: bg }} title={`${months[m]} · S${week + 1}`} />;
    })
  ).flat();

  return (
    <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
      {/* Labels semaines (Y) */}
      <div style={{ display: "flex", flexDirection: "column", gap: 4, paddingTop: 0 }}>
        {weekLabels.map(w => (
          <div key={w} style={{ height: "var(--heat-cell-size, 18px)", display: "flex", alignItems: "center",
                                fontSize: 9, color: "var(--ink-4)", fontFamily: "JetBrains Mono, monospace",
                                lineHeight: 1, userSelect: "none" }}>
            {w}
          </div>
        ))}
      </div>

      <div style={{ flex: 1 }}>
        {/* Grille */}
        <div className="heat">{cells}</div>
        {/* Labels mois (X) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 4, marginTop: 5 }}>
          {months.map((m, i) => <div key={i} className="heat-month">{m}</div>)}
        </div>
      </div>
    </div>
  );
}

window.Charts = { ProfitChart, Spark, Donut, ROIBars, Heatmap };
