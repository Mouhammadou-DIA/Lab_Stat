# Plateforme Décisionnelle 3FPT — Sénégal

Dashboard analytique pour le **Fonds de Financement de la Formation Professionnelle et Technique (3FPT)** du Sénégal. Analyse territoriale, matching formation-emploi et suivi des indicateurs NEET à l'échelle nationale, régionale et communale.

Interface bilingue **FR / EN**, design *Dakar Data Observatory* (palette navy + terracotta), déployée sur Railway (backend) et Vercel (frontend).

---

## Stack technique

| Couche                | Technologie                                                              |
| --------------------- | ------------------------------------------------------------------------ |
| Backend API           | Django 5 + Django REST Framework                                         |
| Base de données      | PostgreSQL (Neon) / SQLite (dev local)                                   |
| Authentification      | SimpleJWT (Bearer tokens)                                                |
| Chatbot IA            | Llama-3.1-8B-Instruct (HuggingFace Inference API)                        |
| Frontend              | React 18 + Vite                                                          |
| Internationalisation  | react-i18next (FR / EN)                                                  |
| Cartes                | Leaflet 1.9 + CartoDB tiles + GeoJSON Points                             |
| Export données       | xlsx (Excel), jspdf + jspdf-autotable (PDF), html2canvas (capture carte) |
| Déploiement backend  | Railway (Gunicorn)                                                       |
| Déploiement frontend | Vercel                                                                   |

---

## Architecture

```
Lab_Stat/
├── backend/
│   ├── accounts/          # Authentification JWT, modèle User (ADMIN / ANALYSTE)
│   ├── localites/         # Régions (14), Départements (46), Communes (558)
│   ├── domaines/          # Domaines, Filières, Sous-filières
│   ├── demandes/          # Demandes de formation (100 478 enregistrements)
│   ├── offres/            # Offres de formation + Établissements
│   ├── marche/            # Marché du travail — taux NEET et emploi par commune
│   ├── potentialites/     # Potentialités économiques par commune
│   ├── recrutement/       # Besoins en recrutement déclarés par les entreprises
│   ├── stats/             # Endpoints analytiques agrégés (KPIs, matching, etc.)
│   ├── chat/              # Chatbot IA (Llama-3.1-8B-Instruct + function calling)
│   └── backend/           # Settings, URLs, WSGI
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   ├── Home.jsx        # Vue nationale + carte régions colorée par NEET
    │   │   ├── Territoire.jsx  # Drill-down région → département → commune
    │   │   ├── Matching.jsx    # Matching offres/demandes + besoins recrutement
    │   │   ├── Login.jsx       # Authentification (panel navy + formulaire blanc)
    │   │   └── AdminPanel.jsx
    │   ├── components/
    │   │   ├── layout/         # Sidebar, Header (switcher FR/EN), Layout, Footer
    │   │   └── ui/
    │   │       ├── ChatWidget.jsx  # Widget chatbot flottant (bas droite)
    │   │       └── ...
    │   ├── context/            # AuthContext (JWT + état de chargement initial)
    │   ├── services/
    │   │   ├── api.js          # Axios avec intercepteur token + clearAuthStorage()
    │   │   ├── auth.js         # Validation rôle côté client (ADMIN / ANALYSTE)
    │   │   └── export.js       # Fonctions d'export : Excel, PDF, carte PNG/PDF
    │   ├── data/
    │   │   ├── regions.json    # GeoJSON régions (bundlé dans Vite)
    │   │   └── departements.json  # GeoJSON départements (bundlé dans Vite)
    │   └── i18n.js             # Dictionnaires complets FR / EN
    └── public/
        ├── geojson/            # Points GeoJSON servis statiquement (communes)
        └── logo.png
```

---

## Données

| Source                      | Volume        | Table PostgreSQL               |
| --------------------------- | ------------- | ------------------------------ |
| Demandes de formation       | 100 478       | `demandes_demande`           |
| Offres de formation         | ~1 200        | `offres_offreformation`      |
| Établissements             | ~300          | `offres_etablissement`       |
| Marché du travail (NEET)   | ~558 communes | `marche_marchetravail`       |
| Potentialités économiques | ~558 communes | `potentialites_potentialite` |
| Besoins recrutement         | variable      | `recrutement_besoin`         |
| Régions                    | 14            | `localites_region`           |
| Départements               | 46            | `localites_departement`      |
| Communes                    | 558           | `localites_commune`          |

---

## Indicateurs produits

### KPIs nationaux (`/api/stats/kpis/`)

| Indicateur               | Description                                    |
| ------------------------ | ---------------------------------------------- |
| `total_demandes`       | Nombre total de demandes de formation          |
| `total_offres`         | Nombre total d'offres de formation disponibles |
| `total_etablissements` | Nombre d'établissements de formation          |
| `taux_neet_moyen`      | Taux NEET moyen national (décimal 0–1)       |
| `taux_emploi_moyen`    | Taux d'emploi moyen national                   |
| `communes_avec_offre`  | Communes couvertes par au moins une offre      |
| `communes_critiques`   | Communes avec NEET ≥ 60%                      |
| `communes_elevees`     | Communes avec 40% ≤ NEET < 60%                |

### Classification NEET des communes

| Niveau   | Seuil             | Couleur carte      |
| -------- | ----------------- | ------------------ |
| Faible   | NEET < 20%        | Vert `#166534`   |
| Modéré | 20% ≤ NEET < 40% | Cyan `#0D7490`   |
| Élevé  | 40% ≤ NEET < 60% | Orange `#C04A12` |
| Critique | NEET ≥ 60%       | Rouge `#D42B48`  |

> Les taux sont stockés en **décimal** (ex : `0.486` = 48,6 %). Multiplier × 100 pour l'affichage.

### Matching formation–emploi (`/api/stats/matching/`)

| Catégorie         | Condition                       | Interprétation                              |
| ------------------ | ------------------------------- | -------------------------------------------- |
| `adequate`       | `demandes ≤ offres`          | L'offre couvre ou dépasse la demande        |
| `tension`        | `1 < ratio ≤ 2`              | La demande dépasse légèrement l'offre     |
| `gap` (déficit) | `ratio > 2` ou `offres = 0` | Grave sous-couverture ou filière sans offre |

`score_adequation` = % des filières avec demande qui possèdent au moins une offre (0–100).

### Autres indicateurs disponibles

| Endpoint                  | Ventilations produites                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `/stats/demandes/`      | par genre, domaine, filière, niveau diplôme, vulnérabilité, situation professionnelle, région, commune, année |
| `/stats/offres/`        | par domaine, filière, produit, durée, établissement, coût moyen, région, commune                               |
| `/stats/marche/`        | NEET moyen/min/max, taux emploi, distribution par catégorie, top communes, par région                             |
| `/stats/potentialites/` | secteurs dominants, par région, liste communes                                                                     |
| `/stats/recrutement/`   | total postes, salaires moyens, par secteur/filière/priorité/contrat/région                                       |

---

## Export des données

Chaque tableau et carte du dashboard dispose d'un bouton **Exporter** :

| Localisation                            | Excel      | PDF        | Image PNG  |
| --------------------------------------- | ---------- | ---------- | ---------- |
| Home — Classement NEET régions        | Disponible | Disponible | —         |
| Home — Carte NEET Sénégal            | —         | Disponible | Disponible |
| Matching — Tableau matching filières  | Disponible | Disponible | —         |
| Matching — Tableau besoins recrutement | Disponible | Disponible | —         |
| Territoire — Tableau communes          | Disponible | Disponible | —         |
| Territoire — Carte départements       | —         | Disponible | Disponible |

Les exports PDF incluent un en-tête bleu 3FPT, le titre, la date de génération et la numérotation des pages. La capture des cartes utilise `html2canvas` (import dynamique) avec `crossOrigin: 'anonymous'` sur les tuiles CartoDB pour respecter les contraintes CORS.

---

## Installation locale

### Prérequis

- Python 3.11+, Node.js 18+, Git

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows : venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env            # Renseigner DATABASE_URL, SECRET_KEY, etc.

python manage.py migrate
python manage.py createsuperuser
python manage.py runserver      # http://localhost:8000
```

### Importer les données (ordre à respecter)

```bash
python manage.py import_localites     data/localites.xlsx
python manage.py import_domaines      data/domaines.xlsx
python manage.py import_offres        data/offres_formation.xlsx
python manage.py import_demandes      data/demandes_formation.xlsx
python manage.py import_marche        data/marche_travail.xlsx
python manage.py import_potentialites data/potentialites.xlsx
python manage.py import_recrutement   data/besoin_recrutement.xlsx
python manage.py import_ministere     data/base_ministere.xlsx
```

### Frontend

```bash
cd frontend
npm install
npm run dev     # http://localhost:3000  (proxy /api → localhost:8000)
npm run build   # Build de production
```

---

## Variables d'environnement (backend `.env`)

```env
DATABASE_URL=postgresql://user:password@host/db?sslmode=require
SECRET_KEY=your-secret-key-here
DEBUG=False
ALLOWED_HOSTS=your-domain.railway.app,localhost
CORS_ALLOWED_ORIGINS=https://your-app.vercel.app,http://localhost:3000
CSRF_TRUSTED_ORIGINS=https://your-app.vercel.app
HUGGINGFACE_API_TOKEN=hf_your_token_here
```

---

## API — Référence rapide

### Authentification

| Méthode | Endpoint               | Description                                       |
| -------- | ---------------------- | ------------------------------------------------- |
| POST     | `/api/auth/login/`   | `{username, password}` → `{access, refresh}` |
| POST     | `/api/auth/refresh/` | `{refresh}` → `{access}`                     |
| GET      | `/api/auth/me/`      | Profil de l'utilisateur connecté                 |

### Endpoints analytiques (`/api/stats/`)

| Endpoint           | Description                              | Filtres disponibles                                                               |
| ------------------ | ---------------------------------------- | --------------------------------------------------------------------------------- |
| `kpis/`          | KPIs nationaux (totaux, NEET moyen)      | —                                                                                |
| `demandes/`      | Répartition des demandes                | `region`, `departement`, `commune`, `annee_source`, `sexe`, `domaine` |
| `offres/`        | Répartition des offres                  | `region`, `departement`, `commune`, `domaine`                             |
| `marche/`        | Taux NEET et emploi                      | `region`, `departement`, `commune`                                          |
| `potentialites/` | Secteurs économiques dominants          | `region`                                                                        |
| `recrutement/`   | Besoins RH des entreprises               | `region`, `departement`, `secteur`                                          |
| `matching/`      | Adéquation offres/demandes par filière | `region`                                                                        |

### Chatbot IA (`/api/chat/`)

| Méthode | Endpoint       | Description                                                                 |
| -------- | -------------- | --------------------------------------------------------------------------- |
| POST     | `/api/chat/` | `{message: "Quel est le taux NEET à Dakar ?"}` → `{response: "..."}` |

Le chatbot utilise **Llama-3.1-8B-Instruct** (HuggingFace API) avec function calling pour identifier automatiquement quel endpoint appeler. Il répond en français naturel à partir des données réelles de l'API.

Exemples de questions :
- "Quel est le taux NEET à Dakar ?"
- "Combien d'offres de formation dans la région de Thiès ?"
- "Quelles sont les filières en déficit ?"
- "Montre-moi les indicateurs nationaux"

Configuration requise : `HUGGINGFACE_API_TOKEN` dans `.env` (voir `backend/chat/README.md`)

Documentation interactive Swagger disponible sur `/swagger/`.

---

## Cartes Leaflet

Les fichiers GeoJSON dans `frontend/src/data/` contiennent des **Points** (centroïdes), non des polygones. Le rendu utilise `L.circleMarker()` via `pointToLayer` :

- Taille du cercle proportionnelle au nombre de communes (`nb_communes`)
- Couleur NEET en 4 niveaux alignés sur la classification backend : vert `<20%` → cyan `20–40%` → orange `40–60%` → rouge `≥60%`
- Fond de carte **CartoDB Light** (`crossOrigin: 'anonymous'` pour compatibilité export)
- Zoom automatique sur les marqueurs au chargement (`fitBounds`) ; navigation vers une sélection via `setView` (animation fluide)
- Tooltips sécurisés contre l'injection XSS via `escHtml()`

---

## Sécurité

- **XSS** : toutes les valeurs injectées dans les tooltips Leaflet passent par `escHtml()`
- **Tokens JWT** : stockés dans `localStorage` ; validation du rôle côté client à chaque lecture (`ADMIN` / `ANALYSTE`)
- **Déconnexion sélective** : `clearAuthStorage()` retire uniquement les 3 clés auth sans vider tout le `localStorage`
- **État de chargement initial** : `AuthContext` démarre en `loading: true` pour éviter les flashs d'écran non authentifié

---

## Rôles utilisateurs

| Rôle        | Accès                                              |
| ------------ | --------------------------------------------------- |
| `ADMIN`    | Tous les endpoints + panel admin (`/admin-panel`) |
| `ANALYSTE` | Lecture seule sur toutes les données               |

---

## Notes développeur

- **Taux NEET stockés en décimal** : `0.486` = 48,6 %. Toujours multiplier × 100 pour l'affichage.
- **Classification NEET** : 4 niveaux cohérents entre backend et frontend — faible < 20 %, modéré 20–40 %, élevé 40–60 %, critique ≥ 60 %.
- **Matching** : `gaps` = demande > 2× offre · `tensions` = ratio 1–2× · `adequate` = offre ≥ demande.
- **Pagination DRF** : `PAGE_SIZE = 50`. Utiliser `?page_size=100` pour tout récupérer.
- **GeoJSON** : `feature.properties.name` (pas `.nom`) pour les noms de régions/départements.
- **GeoJSON bundling** : les fichiers régions et départements sont importés via `src/data/*.json` (import Vite statique).
- **Taux NEET dans `par_region`** : clé `commune__departement__region__nom` (annotation Django ORM).
- **Export carte** : `html2canvas` est chargé en import dynamique (`await import('html2canvas')`). Les tuiles CartoDB sont déclarées avec `crossOrigin: 'anonymous'` pour autoriser la lecture des pixels par le canvas. Le menu dropdown des exports utilise `position: fixed` + `getBoundingClientRect()` pour passer au-dessus des couches Leaflet (z-index 400–1000).
- **i18n** : tout le chrome UI passe par `t()` (react-i18next). Le contenu métier (noms de filières, régions) reste en français depuis l'API.
