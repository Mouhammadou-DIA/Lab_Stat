"""
generate_geojson.py
-------------------
Génère 3 fichiers GeoJSON depuis le fichier Excel des localités :
  - regions.geojson
  - departements.geojson
  - communes.geojson

Colonnes attendues dans l'Excel :
  Region, lat_reg, long_reg,
  Departement, lat_dep, long_dep,
  Commune, lat_com, long_com,
  (+ Region_new, Departement_new, Commune_new si disponibles)

Usage :
  python generate_geojson.py data/localite.xlsx
  python generate_geojson.py data/localite.xlsx --out geojson/
"""

import pandas as pd
import json
import argparse
import unicodedata
import re
from pathlib import Path


# ─────────────────────────────────────────────────────────────
# UTILITAIRES
# ─────────────────────────────────────────────────────────────

def normalize(text):
    """Supprime accents, met en minuscule — pour déduplication."""
    if pd.isna(text):
        return ""
    text = str(text).strip()
    text = unicodedata.normalize("NFKD", text)
    text = text.encode("ascii", "ignore").decode("ascii")
    return text.lower()


def safe_float(value):
    """Convertit en float, None si invalide."""
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def clean_name(value):
    """Retourne le nom propre (stripped), None si vide."""
    if pd.isna(value):
        return None
    val = str(value).strip()
    return val if val else None


def make_point_feature(name, lat, lon, properties: dict) -> dict:
    """Crée un Feature GeoJSON de type Point."""
    return {
        "type": "Feature",
        "geometry": {
            "type": "Point",
            "coordinates": [lon, lat]   # GeoJSON : [longitude, latitude]
        },
        "properties": {
            "name": name,
            **properties
        }
    }


def make_feature_collection(features: list) -> dict:
    """Encapsule une liste de features dans un FeatureCollection."""
    return {
        "type": "FeatureCollection",
        "features": features
    }


# ─────────────────────────────────────────────────────────────
# GÉNÉRATION DES 3 NIVEAUX
# ─────────────────────────────────────────────────────────────

def build_regions(df: pd.DataFrame) -> dict:
    """
    Un Point par Région.
    Propriétés : name, nb_departements, nb_communes
    """
    seen = {}

    for _, row in df.iterrows():
        nom = clean_name(row.get("Region_new") or row.get("Region"))
        if not nom:
            continue
        key = normalize(nom)

        if key not in seen:
            seen[key] = {
                "name"           : nom,
                "lat"            : safe_float(row.get("lat_reg")),
                "lon"            : safe_float(row.get("long_reg")),
                "departements"   : set(),
                "communes"       : set(),
            }

        dep = clean_name(row.get("Departement_new") or row.get("Departement"))
        com = clean_name(row.get("Commune_new")     or row.get("Commune"))
        if dep:
            seen[key]["departements"].add(normalize(dep))
        if com:
            seen[key]["communes"].add(normalize(com))

    features = []
    for data in seen.values():
        lat, lon = data["lat"], data["lon"]
        if lat is None or lon is None:
            print(f"    Région '{data['name']}' : coordonnées manquantes — ignorée")
            continue
        features.append(make_point_feature(
            name=data["name"],
            lat=lat, lon=lon,
            properties={
                "niveau"          : "region",
                "nb_departements" : len(data["departements"]),
                "nb_communes"     : len(data["communes"]),
            }
        ))

    print(f"   {len(features)} régions")
    return make_feature_collection(features)


def build_departements(df: pd.DataFrame) -> dict:
    """
    Un Point par Département.
    Propriétés : name, region, nb_communes
    """
    seen = {}

    for _, row in df.iterrows():
        nom = clean_name(row.get("Departement_new") or row.get("Departement"))
        reg = clean_name(row.get("Region_new")      or row.get("Region"))
        if not nom:
            continue
        key = normalize(nom)

        if key not in seen:
            seen[key] = {
                "name"    : nom,
                "region"  : reg,
                "lat"     : safe_float(row.get("lat_dep")),
                "lon"     : safe_float(row.get("long_dep")),
                "communes": set(),
            }

        com = clean_name(row.get("Commune_new") or row.get("Commune"))
        if com:
            seen[key]["communes"].add(normalize(com))

    features = []
    for data in seen.values():
        lat, lon = data["lat"], data["lon"]
        if lat is None or lon is None:
            print(f"    Département '{data['name']}' : coordonnées manquantes — ignoré")
            continue
        features.append(make_point_feature(
            name=data["name"],
            lat=lat, lon=lon,
            properties={
                "niveau"     : "departement",
                "region"     : data["region"],
                "nb_communes": len(data["communes"]),
            }
        ))

    print(f"   {len(features)} départements")
    return make_feature_collection(features)


def build_communes(df: pd.DataFrame) -> dict:
    """
    Un Point par Commune.
    Propriétés : name, departement, region, id_commune
    """
    seen = {}

    for _, row in df.iterrows():
        nom = clean_name(row.get("Commune_new") or row.get("Commune"))
        dep = clean_name(row.get("Departement_new") or row.get("Departement"))
        reg = clean_name(row.get("Region_new")      or row.get("Region"))
        if not nom:
            continue

        # Clé composite nom + département pour éviter les homonymes
        key = f"{normalize(nom)}|{normalize(dep or '')}"

        if key not in seen:
            # Récupère id_commune si présent
            id_com = None
            if "id_commune" in df.columns:
                raw = row.get("id_commune")
                try:
                    id_com = int(float(raw)) if pd.notna(raw) else None
                except (TypeError, ValueError):
                    id_com = None

            seen[key] = {
                "name"       : nom,
                "departement": dep,
                "region"     : reg,
                "id_commune" : id_com,
                "lat"        : safe_float(row.get("lat_com")),
                "lon"        : safe_float(row.get("long_com")),
            }

    features = []
    missing  = 0
    for data in seen.values():
        lat, lon = data["lat"], data["lon"]
        if lat is None or lon is None:
            missing += 1
            continue
        features.append(make_point_feature(
            name=data["name"],
            lat=lat, lon=lon,
            properties={
                "niveau"      : "commune",
                "id_commune"  : data["id_commune"],
                "departement" : data["departement"],
                "region"      : data["region"],
            }
        ))

    if missing:
        print(f"    {missing} communes sans coordonnées ignorées")
    print(f"   {len(features)} communes")
    return make_feature_collection(features)


# ─────────────────────────────────────────────────────────────
# POINT D'ENTRÉE
# ─────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(
        description="Génère les GeoJSON Région / Département / Commune"
    )
    parser.add_argument("filepath", help="Chemin vers le fichier Excel localite.xlsx")
    parser.add_argument(
        "--out", default="geojson",
        help="Dossier de sortie (défaut: geojson/)"
    )
    args = parser.parse_args()

    # Chargement
    print(f"\n Chargement : {args.filepath}")
    df = pd.read_excel(args.filepath)
    print(f"   {len(df)} lignes chargées")
    print(f"   Colonnes : {list(df.columns)}\n")

    # Création du dossier de sortie
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    # Génération
    print(" Génération des GeoJSON...\n")

    niveaux = {
        "regions.geojson"     : build_regions(df),
        "departements.geojson": build_departements(df),
        "communes.geojson"    : build_communes(df),
    }

    # Écriture
    for filename, geojson in niveaux.items():
        path = out_dir / filename
        with open(path, "w", encoding="utf-8") as f:
            json.dump(geojson, f, ensure_ascii=False, indent=2)
        nb = len(geojson["features"])
        print(f"   {path}  ({nb} features)")

    print("\n Terminé !\n")
    print("Structure GeoJSON produite :")
    print("""
  {
    "type": "FeatureCollection",
    "features": [
      {
        "type": "Feature",
        "geometry": { "type": "Point", "coordinates": [lon, lat] },
        "properties": {
          "name": "Dakar",
          "niveau": "region",          // ou "departement" ou "commune"
          "nb_departements": 4,
          "nb_communes": 19
        }
      },
      ...
    ]
  }
    """)
    print("Usage ECharts (scatter sur carte) :")
    print("""
  fetch('geojson/communes.geojson')
    .then(r => r.json())
    .then(data => {
      const points = data.features.map(f => ({
        name : f.properties.name,
        value: [
          f.geometry.coordinates[0],  // lon
          f.geometry.coordinates[1],  // lat
          // ajouter ici vos métriques : taux_neet, nb_demandes...
        ]
      }));
      // Passer points à votre série ECharts scatter
    });
    """)


if __name__ == "__main__":
    main()
