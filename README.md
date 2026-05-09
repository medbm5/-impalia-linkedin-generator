# LinkedIn Post Generator

**Live** → [https://frontend-9oksqkjsy-medbm5s-projects.vercel.app](https://frontend-9oksqkjsy-medbm5s-projects.vercel.app)

Un outil full-stack qui génère des posts LinkedIn percutants et une note d'intention éditoriale à partir d'une description d'entreprise, d'un brief et d'un ton choisi. Conçu pour les équipes marketing et les fondateurs qui souhaitent produire du contenu LinkedIn de qualité rapidement.

---

## Table des matières

1. [Fonctionnalités](#fonctionnalités)
2. [Architecture](#architecture)
3. [Structure du projet](#structure-du-projet)
4. [Lancer le projet en local](#lancer-le-projet-en-local)
5. [Variables d'environnement](#variables-denvironnement)
6. [API Reference](#api-reference)
7. [Style guide frontend](#style-guide-frontend)
8. [Déploiement](#déploiement)
9. [Limitations et production](#limitations-et-production)

---

## Fonctionnalités

### Génération de contenu
- **Streaming en temps réel** — le post s'affiche mot par mot pendant la génération (Server-Sent Events)
- **Deux sorties** par génération : un post LinkedIn prêt à publier + une note d'intention éditoriale expliquant les choix créatifs
- **4 tons** : Professionnel, Inspirant, Conversationnel, Expert
- **3 longueurs** : Court (~500 car.), Standard (~900 car.), Complet (~1 300 car.)
- **2 langues** : Français, Anglais
- **Rendu Markdown** : les passages en `**gras**` sont rendus en `<strong>` dans l'UI et en police bold dans le PDF

### Cache et performance
- **Cache SHA-256 in-memory** côté serveur avec TTL configurable (1h par défaut)
- Les requêtes identiques (même description + brief + ton + longueur + langue) retournent le résultat instantanément depuis le cache
- Indicateur visuel "Depuis le cache" sur le post et dans le PDF

### Historique local
- Les 5 dernières générations sont conservées dans `localStorage`
- Restauration en un clic : recharge tous les paramètres du formulaire et affiche le résultat
- Bouton pour vider l'historique

### Export PDF
- Export PDF A4 via jsPDF (browser-only, aucune dépendance serveur)
- Contenu exporté : paramètres de génération, description, brief, post LinkedIn, note d'intention
- Compteur de caractères coloré (vert / jaune / rouge) selon la longueur du post
- Support du rendu `**gras**` dans le PDF avec word-wrapping mixte (normal/bold)
- Sanitisation des caractères hors Latin-1 (emoji, flèches) pour éviter les artefacts jsPDF

### Tableau de bord stats
- Page `/stats` avec rafraîchissement automatique toutes les 10 secondes
- KPIs : total requêtes, appels LLM, hits cache, erreurs, taux de cache
- Latence moyenne et P95 (total et LLM uniquement)
- Tokens consommés et coût estimé (GPT-4o pricing)
- Répartition par ton, longueur et langue

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                              │
│                                                             │
│  Next.js 14 App Router (React 18, TypeScript, Tailwind)     │
│                                                             │
│  app/page.tsx          ← orchestrateur d'état principal     │
│  app/stats/page.tsx    ← dashboard stats                    │
│                                                             │
│  components/generator/ ← GeneratorForm, StreamingCard,     │
│                           ResultCards, HistoryPanel,        │
│                           LoadingSkeleton, PdfExportButton  │
│  components/stats/     ← KpiCard, BreakdownBars, etc.       │
│  components/ui/        ← CopyButton, Spinner, Tooltip       │
│                                                             │
│  lib/exportPdf.ts      ← génération PDF côté client         │
│  lib/constants.ts      ← API_URL, options de ton/longueur   │
│  lib/types.ts          ← types TypeScript partagés          │
│  lib/formatters.ts     ← utilitaires de formatage           │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP / SSE
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                    FastAPI (Python 3.10+)                    │
│                                                             │
│  main.py       ← routes, cache, stats, CORS                 │
│  llm.py        ← appels OpenAI (streaming + non-streaming)  │
│  prompts.py    ← SYSTEM_PROMPT + build_user_prompt()        │
│  cache.py      ← InMemoryCache (SHA-256, TTL)               │
│  stats.py      ← InMemoryStats (thread-safe)                │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS
                         ▼
                    OpenAI API (gpt-4o)
```

### Flux de génération (streaming)

```
1. L'utilisateur soumet le formulaire
2. POST /generate/stream  (SSE)
3. Côté serveur :
   a. Vérification du cache SHA-256
   b. Si cache hit → event "done" immédiat
   c. Sinon → appel OpenAI streaming (json_object mode)
      - Extraction de linkedin_post depuis le JSON partiel
      - Yield event "post_delta" à chaque nouveau token
      - Yield event "done" avec les deux champs complets
      - Enregistrement en cache + stats
4. Côté client :
   - "post_delta" → affichage live dans StreamingCard
   - "done" → transition vers ResultCards (post + note)
```

---

## Structure du projet

```
project/
├── backend/
│   ├── main.py           # Application FastAPI, routes /generate, /generate/stream, /stats
│   ├── llm.py            # generate_linkedin_content() + stream_linkedin_content()
│   ├── prompts.py        # Prompts système et utilisateur
│   ├── cache.py          # InMemoryCache avec TTL et clé SHA-256
│   ├── stats.py          # InMemoryStats thread-safe
│   ├── requirements.txt  # fastapi, uvicorn, openai, python-dotenv, httpx
│   └── .env              # OPENAI_API_KEY (ne pas committer)
│
└── frontend/
    ├── app/
    │   ├── page.tsx          # Page principale (orchestrateur d'état)
    │   ├── stats/page.tsx    # Dashboard statistiques
    │   └── layout.tsx        # Layout racine
    ├── components/
    │   ├── generator/
    │   │   ├── GeneratorForm.tsx     # Formulaire avec tous les contrôles
    │   │   ├── LoadingSkeleton.tsx   # Squelette pendant le chargement initial
    │   │   ├── StreamingCard.tsx     # Post en cours de génération (live)
    │   │   ├── ResultCards.tsx       # Post final + note d'intention
    │   │   ├── HistoryPanel.tsx      # Historique localStorage
    │   │   └── PdfExportButton.tsx   # Bouton déclencheur d'export PDF
    │   ├── stats/
    │   │   ├── KpiCard.tsx
    │   │   ├── BreakdownBars.tsx
    │   │   └── ...
    │   └── ui/
    │       ├── CopyButton.tsx
    │       ├── Spinner.tsx
    │       └── Tooltip.tsx
    ├── lib/
    │   ├── constants.ts      # API_URL, HISTORY_KEY, TONE_STYLE, LENGTH_OPTIONS, etc.
    │   ├── types.ts          # Tone, Length, Language, GenerateResult, HistoryEntry
    │   ├── formatters.ts     # charCounterClass()
    │   └── exportPdf.ts      # exportToPdf() — génération PDF client-side
    ├── package.json
    ├── tailwind.config.ts
    └── tsconfig.json
```

---

## Lancer le projet en local

### Prérequis

- Python 3.10+
- Node.js 18+
- Une clé API OpenAI

### Backend

```bash
cd project/backend

# Créer et activer un environnement virtuel
python -m venv venv
source venv/bin/activate        # macOS/Linux
venv\Scripts\activate           # Windows

# Installer les dépendances
pip install -r requirements.txt

# Créer le fichier d'environnement
echo OPENAI_API_KEY=sk-... > .env

# Lancer le serveur
uvicorn main:app --reload --port 8000
```

L'API est disponible sur `http://localhost:8000`.
La documentation interactive Swagger est sur `http://localhost:8000/docs`.

### Frontend

```bash
cd project/frontend

# Installer les dépendances
npm install

# Créer le fichier d'environnement (optionnel si backend sur localhost:8000)
echo NEXT_PUBLIC_API_URL=http://localhost:8000 > .env.local

# Lancer le serveur de développement
npm run dev
```

L'application est disponible sur `http://localhost:3000`.

---

## Variables d'environnement

### Backend (`backend/.env`)

| Variable            | Obligatoire | Défaut | Description |
|---------------------|-------------|--------|-------------|
| `OPENAI_API_KEY`    | Oui         | —      | Clé API OpenAI |
| `CACHE_TTL_SECONDS` | Non         | `3600` | Durée de vie des entrées en cache (secondes) |

### Frontend (`frontend/.env.local`)

| Variable               | Obligatoire | Défaut                    | Description |
|------------------------|-------------|---------------------------|-------------|
| `NEXT_PUBLIC_API_URL`  | Non         | `http://localhost:8000`   | URL du backend FastAPI |

---

## API Reference

### `POST /generate/stream`

Génère un post LinkedIn en streaming (SSE).

**Corps de la requête**

```json
{
  "description": "string (1–2000 car.)",
  "brief": "string (1–500 car.)",
  "tone": "professionnel | inspirant | conversationnel | expert",
  "length": "court | standard | complet",
  "language": "fr | en"
}
```

**Événements SSE émis**

```
data: {"type": "post_delta", "text": "<post accumulé jusqu'ici>"}

data: {"type": "done", "linkedin_post": "...", "intention_note": "...", "cached": false}

data: {"type": "error", "message": "Service IA temporairement indisponible"}
```

### `POST /generate`

Même paramètres que `/generate/stream`, réponse JSON non-streaming.

**Réponse 200**

```json
{
  "linkedin_post": "string",
  "intention_note": "string",
  "cached": true | false
}
```

### `GET /stats`

Retourne les statistiques d'utilisation depuis le démarrage du serveur.

```json
{
  "server": { "started_at": "...", "uptime_seconds": 0, "model": "gpt-4o" },
  "requests": { "total": 0, "llm_calls": 0, "cache_hits": 0, "errors": 0, "cache_hit_rate": 0.0, "error_rate": 0.0 },
  "latency_ms": { "avg_total": 0.0, "avg_llm_only": 0.0, "p95_total": null, "p95_llm_only": null },
  "tokens": { "prompt_total": 0, "completion_total": 0, "grand_total": 0, ... },
  "cost_usd": { "input": 0.0, "output": 0.0, "total": 0.0, "avg_per_generation": 0.0, ... },
  "breakdown": { "by_tone": {}, "by_length": {}, "by_language": {} },
  "cache": { "live_entries": 0, "ttl_seconds": 3600, "algorithm": "SHA-256", "key_fields": [...] }
}
```

---

## Style guide frontend

### Stack

- **Next.js 14** (App Router) — `app/` directory, composants serveur/client mixtes
- **React 18** — hooks, `useState`, `useEffect`, `useRef`
- **TypeScript 5** — strict, tous les types dans `lib/types.ts`
- **Tailwind CSS 3.4** — utilitaires uniquement, pas de CSS custom
- **jsPDF 4.2** — import dynamique (`await import("jspdf")`) pour rester browser-only

### Conventions

**Composants**
- Un composant par fichier, export par défaut
- Nommage PascalCase pour les composants, camelCase pour les fonctions utilitaires
- Les composants purement visuels (icônes, boutons) sont définis dans le même fichier s'ils ne sont utilisés que localement

**Typage**
- Toujours typer les props avec une `interface Props { ... }` locale ou un type inline
- Les types partagés vivent dans `lib/types.ts`
- Préférer les unions littérales (`"fr" | "en"`) aux enums

**État**
- L'état de l'application (form, streaming, result, error, history) est centralisé dans `app/page.tsx`
- Les composants enfants reçoivent des callbacks, ils ne mutent pas l'état directement

**Tailwind**
- Palette principale : `slate-*` pour les neutres, `blue-600` pour l'accent, `indigo-*` pour la note éditoriale
- Composants cards : `rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100`
- Badges : `inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold`

**Markdown inline (`**bold**`)**
- Utiliser `renderPost()` (défini dans `ResultCards.tsx` et `StreamingCard.tsx`) pour les contenus qui peuvent contenir du markdown
- Pattern de split : `/(\*\*[^*]+\*\*)/g`

**Export PDF**
- Toujours sanitiser les textes avec `sanitize()` avant de les passer à jsPDF (Helvetica = Latin-1 uniquement)
- Pour les textes pouvant contenir du `**gras**`, utiliser `renderBody()` qui gère le word-wrapping mixte

### Palettes de couleurs (Tailwind → PDF)

| Usage | Tailwind | jsPDF RGB |
|---|---|---|
| Fond header PDF | — | `(15, 23, 42)` = slate-900 |
| Accent bleu | `blue-600` | `(37, 99, 235)` |
| Accent indigo | `indigo-500` | `(99, 102, 241)` |
| Texte principal | `slate-800` | `(15, 23, 42)` |
| Texte secondaire | `slate-500` | `(100, 116, 139)` |
| Labels | `slate-400` | `(148, 163, 184)` |

---

## Déploiement

### Environnement de production actuel

| Service | URL |
|---|---|
| Frontend (Vercel) | https://frontend-9oksqkjsy-medbm5s-projects.vercel.app |
| Backend (Render) | à déployer — voir ci-dessous |

### Frontend — Vercel (déployé)

Le frontend est déployé sur Vercel via le Vercel CLI :

```bash
cd project/frontend
npm install -g vercel
vercel --prod
```

Variables d'environnement à configurer dans **Vercel → Settings → Environment Variables** :

| Variable | Valeur |
|---|---|
| `NEXT_PUBLIC_API_URL` | URL publique du backend Render |

### Backend — Render

1. Pousser le dépôt sur GitHub
2. Créer un nouveau **Web Service** sur [render.com](https://render.com)
3. Connecter le dépôt GitHub, définir le **Root Directory** sur `backend`
4. Configurer :
   - **Runtime** : Python 3
   - **Build Command** : `pip install -r requirements.txt`
   - **Start Command** : `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Ajouter les variables d'environnement dans **Render → Environment** :
   - `OPENAI_API_KEY` → votre clé API OpenAI
   - `CACHE_TTL_SECONDS` → `3600` (optionnel)
6. Une fois déployé, copier l'URL Render et la renseigner dans la variable `NEXT_PUBLIC_API_URL` côté Vercel, puis redéployer le frontend (`vercel --prod`)

---

## Limitations et production

| Limitation | Impact | Solution recommandée |
|---|---|---|
| **Cache in-memory** | Perdu au redémarrage du serveur | Remplacer `InMemoryCache` par Redis |
| **Stats in-memory** | Perdues au redémarrage | Persister dans PostgreSQL ou InfluxDB |
| **CORS ouvert** (`allow_origins=["*"]`) | Acceptable en dev uniquement | Restreindre à l'URL Vercel en production |
| **Pas d'authentification** | Endpoint `/generate` public | Ajouter une API key ou OAuth avant mise en production |
| **Pas de rate limiting** | Risque d'abus et de surcoût OpenAI | Ajouter `slowapi` ou un middleware de rate limiting |
| **Clé OpenAI côté serveur uniquement** | Aucune exposition côté client | Déjà correct — ne pas exposer la clé en frontend |
