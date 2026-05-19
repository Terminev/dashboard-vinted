# Reventes — Tableau de bord Vinted

Un dashboard personnel pour suivre et analyser son activité de revente sur Vinted. Pas de compte en ligne, pas d'API Vinted — juste une interface locale, rapide à lancer, qui tourne entièrement sur ta machine.

---

## Pour qui ?

Pour les revendeurs Vinted qui veulent un suivi sérieux de leur activité sans passer par des tableurs Excel ou Google Sheets. Si tu veux savoir combien tu gagnes vraiment (après frais de protection et livraison), quelles catégories sont les plus rentables, et combien de temps tes articles restent en ligne avant d'être vendus — c'est fait pour toi.

---

## Ce que ça fait

### KPIs principaux
- **Chiffre d'affaires** total sur les ventes soldées
- **Profit net** après déduction des frais de protection acheteur et des frais de port
- **ROI moyen** (marge nette rapportée au coût d'achat)
- **Nombre d'articles vendus** et panier moyen

### Frais détaillés
- Suivi de la protection acheteur Vinted (calculée automatiquement à 5% + 0,70 €, ajustable)
- Suivi des frais de livraison (Colissimo, Mondial Relay…)

### Tableaux & graphiques
- **Tableau des transactions** — toutes tes ventes, modifiables en un clic
- **Profit cumulé dans le temps** — courbe multi-séries (profit net, revenu brut, coût d'achat)
- **Statuts des articles** — donut chart (Vendu / En vente / Perte·Cassé)
- **Délai moyen de vente** — en jours, calculé sur les ventes tracées
- **ROI par catégorie** — barres centrées sur 0 pour comparer les catégories
- **Heatmap de saisonnalité** — visualise les mois où tu vends le plus

### Gestion des articles
- Ajout d'un article (nom, catégorie, état, prix d'achat, prix de vente, frais, date)
- Modification d'un article existant (clic sur la ligne dans le tableau)
- Statuts : En vente, Vendu, Perte/Cassé, Retour
- Catégories personnalisées en plus des 16 catégories par défaut

### Import / Export
- Export de toutes les données en JSON
- Import depuis un fichier JSON (remplace les données existantes)

### Personnalisation
- Thème clair / sombre
- Couleur d'accent personnalisable (4 choix prédéfinis)
- Heatmap de saisonnalité activable/désactivable

---

## Stack technique

| Élément | Détail |
|---|---|
| UI | React 18 (chargé via CDN, pas de bundler) |
| JSX | Babel Standalone — transpilé directement dans le navigateur |
| Backend local | `json-server` 0.17.4 — sert l'API REST **et** les fichiers statiques |
| Données | `db.json` — fichier local, aucune donnée envoyée en ligne |
| CSS | CSS custom (pas de framework UI) |
| Police | JetBrains Mono (Google Fonts) |

> Pas de build, pas de Webpack, pas de Vite. Tu lances une commande, tu ouvres le navigateur, c'est prêt.

---

## Installation & lancement

### Prérequis

- [Node.js](https://nodejs.org/) (v16 ou supérieur)
- npm

### Étapes

```bash
# 1. Cloner le dépôt
git clone https://github.com/Terminev/dashboard-vinted.git
cd dashboard-vinted

# 2. Installer les dépendances
npm install

# 3. Lancer le serveur
npm start
```

Puis ouvrir [http://localhost:3000](http://localhost:3000) dans le navigateur.

> `json-server` fait office de serveur web ET d'API REST sur le même port 3000.  
> Le fichier `db.json` est créé automatiquement vide au premier lancement.

---

## Structure des fichiers

```
dashboard-vinted/
├── index.html          # Point d'entrée HTML
├── app.jsx             # Composant racine — logique principale, état global
├── cards.jsx           # TopBar, KPI, tableau des transactions
├── charts.jsx          # Graphiques (ProfitChart, Donut, ROIBars, Heatmap)
├── drawer.jsx          # Formulaires d'ajout et de modification d'article
├── data.jsx            # Fonctions de calcul (séries, catégories, heatmap, frais)
├── tweaks-panel.jsx    # Panneau de personnalisation (thème, accent, blocs)
├── styles.css          # Styles globaux
├── db.json             # Base de données locale (JSON)
└── package.json
```

---

## Données & confidentialité

Toutes les données restent sur ta machine dans `db.json`. Aucune donnée n'est envoyée à un serveur externe. Les seules requêtes réseau sont :
- Le chargement de React, ReactDOM et Babel depuis `unpkg.com` (au premier chargement sans cache)
- La police JetBrains Mono depuis Google Fonts

---

## Format d'un article (`db.json`)

```json
{
  "id": 1,
  "item": "Veste The North Face",
  "cat": "Vestes & manteaux",
  "cond": "Très bon état",
  "buy": 25,
  "sell": 65,
  "fees_prot": 3.95,
  "fees_ship": 4.99,
  "days": 12,
  "state": "sold",
  "date": "14 janv.",
  "listedAt": "2025-01-14",
  "notes": ""
}
```

| Champ | Description |
|---|---|
| `state` | `live` · `sold` · `lost` · `ret` |
| `buy` | Prix d'achat |
| `sell` | Prix de vente |
| `fees_prot` | Protection acheteur Vinted |
| `fees_ship` | Frais de livraison |
| `days` | Nombre de jours avant vente |
| `listedAt` | Date de mise en ligne (format ISO `YYYY-MM-DD`) |

---

## Licence

Projet personnel, open source. Libre d'utilisation et de modification.

---

Projet réalisé par [Terminev](https://github.com/Terminev)
