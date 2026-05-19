/* ---------- Drawers ---------- */
const { useState: useStateD, useEffect: useEffectD } = React;

const DEFAULT_CATS = [
  "Vestes & manteaux", "Robes", "Sneakers", "Jeans & pantalons", "Sacs",
  "Pulls & sweats", "Accessoires", "Hauts", "Jupes", "Shorts & bermudas",
  "Chaussures", "Lingerie & pyjamas", "Bijoux", "Montres", "Sport & outdoor", "Enfants",
];
const COND  = ["Neuf avec étiquette", "Très bon état", "Bon état", "Satisfaisant"];
const THUMBS = ["a", "b", "c", "d", "e", "f"];

const STATE_OPTS = [
  { v: "live",      label: "En vente" },
  { v: "sold",      label: "Vendu" },
  { v: "lost",      label: "Perte / cassé" },
  { v: "ret",       label: "Retour" },
  { v: "cancelled", label: "Annulée" },
];

const CANCEL_REASONS = [
  "Acheteur a annulé",
  "Prix trop bas",
  "Article vendu ailleurs",
  "Article endommagé",
  "Délai dépassé",
  "Problème avec l'acheteur",
];

function resizePhoto(file, cb) {
  const reader = new FileReader();
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => {
      const max = 400;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width  = Math.round(img.width  * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      cb(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

/* ===== AddProductDrawer ===== */
function AddProductDrawer({ open, onClose, onSubmit, cats = DEFAULT_CATS, onAddCategory }) {
  const today = new Date().toISOString().slice(0, 10);
  const getInit = () => ({ name: "", cat: cats[0] || DEFAULT_CATS[0], cond: "Très bon état", buy: "", ask: "", fees_prot: "", fees_ship: "", date: today, notes: "", photo: "" });
  const [f, setF] = useStateD(getInit());
  const [showAddCat, setShowAddCat] = useStateD(false);
  const [newCatName, setNewCatName] = useStateD("");
  const photoRef = React.useRef(null);

  useEffectD(() => {
    if (!open) return;
    const onKey = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffectD(() => { if (open) { setF(getInit()); setShowAddCat(false); setNewCatName(""); } }, [open]); // eslint-disable-line

  function up(k, v) { setF(prev => ({ ...prev, [k]: v })); }

  function confirmAddCat() {
    const name = newCatName.trim();
    if (!name) return;
    onAddCategory && onAddCategory(name);
    up("cat", name);
    setShowAddCat(false);
    setNewCatName("");
  }

  const buyNum  = parseFloat(f.buy)      || 0;
  const askNum  = parseFloat(f.ask)      || 0;
  const protNum = parseFloat(f.fees_prot) || 0;
  const shipNum = parseFloat(f.fees_ship) || 0;
  const margin  = buyNum > 0 ? ((askNum - buyNum - protNum - shipNum) / buyNum * 100) : 0;
  // Suggestion frais protection Vinted : 5% + 0.70€
  const suggestProt = askNum > 0 ? (askNum * 0.05 + 0.70).toFixed(2) : null;
  const valid = f.name.trim() && buyNum > 0;

  function submit() {
    if (!valid) return;
    const fr = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short" }).format(new Date(f.date));
    onSubmit({ date: fr, listedAt: f.date, item: f.name.trim(), cat: f.cat, buy: buyNum, sell: askNum, fees_prot: protNum, fees_ship: shipNum, days: 0, state: "live", th: THUMBS[Math.floor(Math.random() * THUMBS.length)], cond: f.cond, notes: f.notes, photo: f.photo || null });
    onClose();
  }

  return (
    <div className={"modal-scrim" + (open ? " open" : "")} onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} aria-hidden={!open}>
        <div className="modal-head">
          <div>
            <h2>Ajouter un produit</h2>
            <div className="step">Sera mis <b style={{color: "var(--ink)"}}>en vente</b> immédiatement</div>
          </div>
          <button className="close" onClick={onClose} aria-label="Fermer">✕</button>
        </div>

        <div className="modal-body">
          <div className="field">
            <span className="field-label">Titre de l'annonce</span>
            <input className="input" placeholder="ex. Trench beige Burberry vintage"
                   value={f.name} onChange={e => up("name", e.target.value)} />
          </div>

          <div className="field">
            <span className="field-label">Photo</span>
            <div className="photo-upload-zone" onClick={() => photoRef.current.click()}>
              {f.photo
                ? <img src={f.photo} className="photo-preview" alt="" />
                : <div className="photo-upload-placeholder">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" width="24" height="24" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
                    </svg>
                    <span>Cliquer pour ajouter une photo</span>
                  </div>
              }
            </div>
            {f.photo && (
              <button className="chip" style={{marginTop: 6, fontSize: 11}} onClick={e => { e.stopPropagation(); up("photo", ""); }}>Supprimer la photo</button>
            )}
            <input ref={photoRef} type="file" accept="image/*" style={{display:"none"}}
                   onChange={e => { if (e.target.files[0]) resizePhoto(e.target.files[0], url => up("photo", url)); e.target.value = ""; }} />
          </div>

          <div className="field">
            <span className="field-label">Catégorie</span>
            <div className="chip-row">
              {cats.slice(0, 5).map(c => (
                <button key={c} className={"chip" + (f.cat === c ? " on" : "")} onClick={() => up("cat", c)}>{c}</button>
              ))}
              {cats.length > 5 && (
                <select className="chip" style={{appearance: "auto", paddingRight: 24}}
                        value={cats.slice(0, 5).includes(f.cat) ? "" : f.cat}
                        onChange={e => up("cat", e.target.value)}>
                  <option value="">Plus…</option>
                  {cats.slice(5).map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              )}
            </div>
            {showAddCat ? (
              <div className="add-cat-row">
                <input className="input" style={{flex: 1, fontSize: 13}} autoFocus
                       placeholder="Nom de la catégorie…"
                       value={newCatName} onChange={e => setNewCatName(e.target.value)}
                       onKeyDown={e => { if (e.key === "Enter") confirmAddCat(); if (e.key === "Escape") { setShowAddCat(false); setNewCatName(""); }}} />
                <button className="chip on" onClick={confirmAddCat}>Ajouter</button>
                <button className="chip" onClick={() => { setShowAddCat(false); setNewCatName(""); }}>✕</button>
              </div>
            ) : (
              <button className="chip add-cat-btn" onClick={() => setShowAddCat(true)}>＋ Nouvelle catégorie</button>
            )}
          </div>

          <div className="field-row">
            <div className="field">
              <span className="field-label">Prix d'achat</span>
              <div className="input-with-suffix">
                <input className="input mono" type="number" placeholder="0,00"
                       value={f.buy} onChange={e => up("buy", e.target.value)} />
                <span className="suffix">€</span>
              </div>
            </div>
            <div className="field">
              <span className="field-label">Prix demandé</span>
              <div className="input-with-suffix">
                <input className="input mono" type="number" placeholder="0,00"
                       value={f.ask} onChange={e => up("ask", e.target.value)} />
                <span className="suffix">€</span>
              </div>
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <div className="field-label-row">
                <span className="field-label">Protection acheteur</span>
                {suggestProt && <span className="field-hint" onClick={() => up("fees_prot", suggestProt)}>auto {suggestProt}€</span>}
              </div>
              <div className="input-with-suffix">
                <input className="input mono" type="number" step="0.01" placeholder="0,00"
                       value={f.fees_prot} onChange={e => up("fees_prot", e.target.value)} />
                <span className="suffix">€</span>
              </div>
            </div>
            <div className="field">
              <span className="field-label">Frais de port</span>
              <div className="input-with-suffix">
                <input className="input mono" type="number" step="0.01" placeholder="0,00"
                       value={f.fees_ship} onChange={e => up("fees_ship", e.target.value)} />
                <span className="suffix">€</span>
              </div>
            </div>
          </div>

          {buyNum > 0 && askNum > 0 && (
            <div className="preview-stripe">
              <span className="label">Marge nette</span>
              <span className="mono" style={{color: margin >= 0 ? "var(--accent-ink)" : "var(--warn-ink)"}}>
                {margin >= 0 ? "+" : ""}{margin.toFixed(0)}%
              </span>
              <span style={{flex: 1}} />
              <span className="label">Profit potentiel</span>
              <span className="mono">{(askNum - buyNum - protNum - shipNum).toFixed(2)}€</span>
            </div>
          )}

          <div className="field" style={{marginTop: 16}}>
            <span className="field-label">État du produit</span>
            <div className="chip-row">
              {COND.map(c => (
                <button key={c} className={"chip" + (f.cond === c ? " on" : "")} onClick={() => up("cond", c)}>{c}</button>
              ))}
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <span className="field-label">Date d'achat</span>
              <input className="input mono" type="date" value={f.date} onChange={e => up("date", e.target.value)} />
            </div>
            <div className="field">
              <span className="field-label">Référence</span>
              <input className="input mono" placeholder="auto-générée" disabled />
            </div>
          </div>

          <div className="field">
            <span className="field-label">Notes (privé)</span>
            <textarea className="textarea" placeholder="Petit défaut sur la doublure, lavé au pressing…"
                      value={f.notes} onChange={e => up("notes", e.target.value)} />
          </div>
        </div>

        <div className="modal-foot">
          <button className="btn ghost" onClick={onClose}>Annuler</button>
          <button className="btn" onClick={submit} disabled={!valid}
                  style={{opacity: valid ? 1 : 0.45, cursor: valid ? "pointer" : "not-allowed"}}>
            <span className="plus">+</span> Mettre en vente
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===== EditProductDrawer ===== */
function EditProductDrawer({ open, row, onClose, onSubmit, onDelete, cats = DEFAULT_CATS, onAddCategory }) {
  const [f, setF] = useStateD(null);
  const [showAddCat, setShowAddCat] = useStateD(false);
  const [newCatName, setNewCatName] = useStateD("");
  const [confirmDelete, setConfirmDelete] = useStateD(false);
  const photoRefEdit = React.useRef(null);

  useEffectD(() => {
    if (open && row) {
      setF({
        name:      row.item       || "",
        cat:       row.cat        || cats[0] || DEFAULT_CATS[0],
        state:     row.state      || "live",
        cond:      row.cond       || "Très bon état",
        buy:       row.buy       != null ? String(row.buy)       : "",
        sell:      row.sell      != null ? String(row.sell)      : "",
        fees_prot: row.fees_prot != null ? String(row.fees_prot) : (row.fees != null ? String(row.fees) : ""),
        fees_ship: row.fees_ship != null ? String(row.fees_ship) : "0",
        days:          row.days          != null ? String(row.days) : "",
        notes:         row.notes         || "",
        photo:         row.photo         || "",
        cancel_reason: row.cancel_reason || "",
      });
    }
  }, [open, row]);

  useEffectD(() => {
    if (!open) { setShowAddCat(false); setNewCatName(""); setConfirmDelete(false); return; }
    const onKey = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function up(k, v) { setF(prev => ({ ...prev, [k]: v })); }

  function confirmAddCatEdit() {
    const name = newCatName.trim();
    if (!name) return;
    onAddCategory && onAddCategory(name);
    up("cat", name);
    setShowAddCat(false);
    setNewCatName("");
  }

  const buyNum  = f ? parseFloat(f.buy)       || 0 : 0;
  const sellNum = f ? parseFloat(f.sell)      || 0 : 0;
  const protNum = f ? parseFloat(f.fees_prot) || 0 : 0;
  const shipNum = f ? parseFloat(f.fees_ship) || 0 : 0;
  const daysNum = f ? parseInt(f.days)        || 0 : 0;
  const suggestProtEdit = (f && sellNum > 0) ? (sellNum * 0.05 + 0.70).toFixed(2) : null;
  const net     = (f && f.state !== "live") ? +(sellNum - buyNum - protNum - shipNum).toFixed(2) : null;
  const roi     = (net !== null && buyNum > 0) ? ((net / buyNum) * 100).toFixed(0) : null;
  const valid   = f && f.name.trim() && buyNum > 0;

  function submit() {
    if (!valid) return;
    const days = row.listedAt
      ? Math.floor((Date.now() - new Date(row.listedAt)) / 86400000)
      : daysNum;
    const cancel_reason = f.state === "cancelled" ? (f.cancel_reason || "") : "";
    onSubmit({ ...row, item: f.name.trim(), cat: f.cat, state: f.state, cond: f.cond, buy: buyNum, sell: sellNum, fees_prot: protNum, fees_ship: shipNum, days, notes: f.notes, photo: f.photo || null, cancel_reason });
    onClose();
  }

  return (
    <div className={"modal-scrim" + (open ? " open" : "")} onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} aria-hidden={!open}>
        {f && (
          <React.Fragment>
            <div className="modal-head">
              <div>
                <h2>Modifier le produit</h2>
                <div className="step">
                  <span className="mono" style={{color: "var(--ink)"}}>{row && `#${String(row.id).padStart(4, '0')}`}</span>
                  <span style={{color: "var(--ink-3)"}}> · {row && row.date}</span>
                </div>
              </div>
              <button className="close" onClick={onClose} aria-label="Fermer">✕</button>
            </div>

            <div className="modal-body">
              <div className="field">
                <span className="field-label">Titre de l'annonce</span>
                <input className="input" value={f.name} onChange={e => up("name", e.target.value)} />
              </div>

              <div className="field">
                <span className="field-label">Photo</span>
                <div className="photo-upload-zone" onClick={() => photoRefEdit.current.click()}>
                  {f.photo
                    ? <img src={f.photo} className="photo-preview" alt="" />
                    : <div className="photo-upload-placeholder">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" width="24" height="24" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
                        </svg>
                        <span>Cliquer pour ajouter une photo</span>
                      </div>
                  }
                </div>
                {f.photo && (
                  <button className="chip" style={{marginTop: 6, fontSize: 11}} onClick={e => { e.stopPropagation(); up("photo", ""); }}>Supprimer la photo</button>
                )}
                <input ref={photoRefEdit} type="file" accept="image/*" style={{display:"none"}}
                       onChange={e => { if (e.target.files[0]) resizePhoto(e.target.files[0], url => up("photo", url)); e.target.value = ""; }} />
              </div>

              <div className="field">
                <span className="field-label">Catégorie</span>
                <div className="chip-row">
                  {cats.slice(0, 5).map(c => (
                    <button key={c} className={"chip" + (f.cat === c ? " on" : "")} onClick={() => up("cat", c)}>{c}</button>
                  ))}
                  {cats.length > 5 && (
                    <select className="chip" style={{appearance: "auto", paddingRight: 24}}
                            value={cats.slice(0, 5).includes(f.cat) ? "" : f.cat}
                            onChange={e => up("cat", e.target.value)}>
                      <option value="">Plus…</option>
                      {cats.slice(5).map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  )}
                </div>
                {showAddCat ? (
                  <div className="add-cat-row">
                    <input className="input" style={{flex: 1, fontSize: 13}} autoFocus
                           placeholder="Nom de la catégorie…"
                           value={newCatName} onChange={e => setNewCatName(e.target.value)}
                           onKeyDown={e => { if (e.key === "Enter") confirmAddCatEdit(); if (e.key === "Escape") { setShowAddCat(false); setNewCatName(""); }}} />
                    <button className="chip on" onClick={confirmAddCatEdit}>Ajouter</button>
                    <button className="chip" onClick={() => { setShowAddCat(false); setNewCatName(""); }}>✕</button>
                  </div>
                ) : (
                  <button className="chip add-cat-btn" onClick={() => setShowAddCat(true)}>＋ Nouvelle catégorie</button>
                )}
              </div>

              <div className="field">
                <span className="field-label">Statut</span>
                <div className="chip-row">
                  {STATE_OPTS.map(o => (
                    <button key={o.v} className={"chip" + (f.state === o.v ? " on" : "")} onClick={() => up("state", o.v)}>
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              {f.state === "cancelled" && (
                <div className="field">
                  <span className="field-label">Raison d'annulation</span>
                  <div className="chip-row" style={{marginBottom: 8, flexWrap: "wrap"}}>
                    {CANCEL_REASONS.map(r => (
                      <button key={r} className={"chip" + (f.cancel_reason === r ? " on" : "")} onClick={() => up("cancel_reason", r)}>{r}</button>
                    ))}
                  </div>
                  <input className="input" placeholder="Ou saisir / préciser…"
                         value={f.cancel_reason} onChange={e => up("cancel_reason", e.target.value)} />
                </div>
              )}

              <div className="field-row">
                <div className="field">
                  <span className="field-label">Prix d'achat</span>
                  <div className="input-with-suffix">
                    <input className="input mono" type="number" step="0.01"
                           value={f.buy} onChange={e => up("buy", e.target.value)} />
                    <span className="suffix">€</span>
                  </div>
                </div>
                <div className="field">
                  <span className="field-label">{f.state === "live" ? "Prix demandé" : "Prix de vente"}</span>
                  <div className="input-with-suffix">
                    <input className="input mono" type="number" step="0.01"
                           value={f.sell} onChange={e => up("sell", e.target.value)} />
                    <span className="suffix">€</span>
                  </div>
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <div className="field-label-row">
                    <span className="field-label">Protection acheteur</span>
                    {suggestProtEdit && <span className="field-hint" onClick={() => up("fees_prot", suggestProtEdit)}>auto {suggestProtEdit}€</span>}
                  </div>
                  <div className="input-with-suffix">
                    <input className="input mono" type="number" step="0.01" placeholder="0,00"
                           value={f.fees_prot} onChange={e => up("fees_prot", e.target.value)} />
                    <span className="suffix">€</span>
                  </div>
                </div>
                <div className="field">
                  <span className="field-label">Frais de port</span>
                  <div className="input-with-suffix">
                    <input className="input mono" type="number" step="0.01" placeholder="0,00"
                           value={f.fees_ship} onChange={e => up("fees_ship", e.target.value)} />
                    <span className="suffix">€</span>
                  </div>
                </div>
              </div>

              {net !== null && buyNum > 0 && sellNum > 0 && (
                <div className="preview-stripe">
                  <span className="label">Profit net</span>
                  <span className="mono" style={{color: net >= 0 ? "var(--accent-ink)" : "var(--warn-ink)", fontWeight: 600}}>
                    {net >= 0 ? "+" : ""}{net.toFixed(2)}€
                  </span>
                  <span style={{flex: 1}} />
                  <span className="label">ROI</span>
                  <span className="mono" style={{color: net >= 0 ? "var(--ink)" : "var(--warn-ink)"}}>
                    {roi >= 0 ? "+" : ""}{roi}%
                  </span>
                </div>
              )}

              <div className="field" style={{marginTop: 16}}>
                <span className="field-label">État du produit</span>
                <div className="chip-row">
                  {COND.map(c => (
                    <button key={c} className={"chip" + (f.cond === c ? " on" : "")} onClick={() => up("cond", c)}>{c}</button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">Notes (privé)</span>
                <textarea className="textarea" value={f.notes} onChange={e => up("notes", e.target.value)}
                          placeholder="Notes internes…" />
              </div>
            </div>

            <div className="modal-foot">
              {confirmDelete ? (
                <React.Fragment>
                  <span style={{fontSize: 12, color: "var(--warn-ink)", marginRight: "auto", alignSelf: "center"}}>Supprimer définitivement ?</span>
                  <button className="btn ghost" onClick={() => setConfirmDelete(false)}>Annuler</button>
                  <button className="btn" style={{background: "var(--warn)", color: "#fff", borderColor: "var(--warn)"}}
                          onClick={() => { onDelete && onDelete(row.id); onClose(); }}>
                    Confirmer
                  </button>
                </React.Fragment>
              ) : (
                <React.Fragment>
                  {onDelete && (
                    <button className="btn ghost" style={{color: "var(--warn)", borderColor: "var(--warn)", marginRight: "auto"}}
                            onClick={() => setConfirmDelete(true)}>
                      Supprimer
                    </button>
                  )}
                  <button className="btn ghost" onClick={onClose}>Annuler</button>
                  <button className="btn" onClick={submit} disabled={!valid}
                          style={{opacity: valid ? 1 : 0.45, cursor: valid ? "pointer" : "not-allowed"}}>
                    Enregistrer
                  </button>
                </React.Fragment>
              )}
            </div>
          </React.Fragment>
        )}
      </div>
    </div>
  );
}

/* ===== Toast ===== */
function Toast({ show, label }) {
  return (
    <div className={"toast" + (show ? " show" : "")}>
      <span className="check">✓</span>{label}
    </div>
  );
}

window.Drawers = { AddProductDrawer, EditProductDrawer, DEFAULT_CATS };
window.AddProductDrawer = AddProductDrawer;
window.Toast = Toast;
