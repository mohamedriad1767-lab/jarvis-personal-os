# Jarvis — Personal OS

Local-first personal OS for body tracking, sales performance, and agency revenue.
Next.js 14, Tailwind, Recharts. No backend, no auth, no database — everything lives in `localStorage`.

## Démarrer

```bash
npm install
npm run dev
```

Ouvre <http://localhost:3000>.

## Modules

- `/` — Dashboard central (morning check-in)
- `/body` — Import Hevy, progression lifts, volume, mensurations
- `/performance` — Compteurs BD (appels, RDV, deals) + historique 7 jours
- `/agence` — Pipeline prospects (kanban 4 colonnes), revenus, MRR

## Stockage

Toutes les données sont en `localStorage`, préfixées par `jarvis_`.
Aucune dépendance réseau hors fonts Google.

## Stack

- Next.js 14 (App Router)
- Tailwind CSS
- Recharts
- TypeScript
