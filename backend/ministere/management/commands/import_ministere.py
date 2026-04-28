import re
import unicodedata

import pandas as pd
from django.core.management.base import BaseCommand

from ministere.models import BesoinMinistere


def _norm(s: str) -> str:
    s = str(s or '').strip().lower()
    s = ''.join(
        c for c in unicodedata.normalize('NFKD', s)
        if not unicodedata.combining(c)
    )
    s = re.sub(r'\s+', ' ', s)
    return s


def _pick_col(cols, candidates):
    cols_norm = { _norm(c): c for c in cols }
    for cand in candidates:
        key = _norm(cand)
        if key in cols_norm:
            return cols_norm[key]
    # fallback: contains
    for cand in candidates:
        key = _norm(cand)
        for k, orig in cols_norm.items():
            if key in k:
                return orig
    return None


REGIONS_MAP = {
    'dakar': 'Dakar',
    'diourbel': 'Diourbel',
    'fatick': 'Fatick',
    'kaffrine': 'Kaffrine',
    'kaolack': 'Kaolack',
    'kedougou': 'Kedougou',
    'kolda': 'Kolda',
    'louga': 'Louga',
    'matam': 'Matam',
    'saint-louis': 'Saint-Louis',
    'sedhiou': 'Sedhiou',
    'tambacounda': 'Tambacounda',
    'thies': 'Thies',
    'ziguinchor': 'Ziguinchor',
    # cas observé dans la base fournie
    'rufisque': 'Dakar',
}


def normalize_region(value):
    raw = str(value or '').strip()
    key = _norm(raw)
    key = key.replace('�', '')
    return REGIONS_MAP.get(key, raw or 'Inconnu')


class Command(BaseCommand):
    help = "Importer la base ministère (Excel)"

    def add_arguments(self, parser):
        parser.add_argument("filepath", type=str)

    def handle(self, *args, **options):
        df = pd.read_excel(options["filepath"])
        errors = []

        # Column mapping ajusté à la base ministère fournie
        col_branche = _pick_col(df.columns, ['Branche d\'activité', 'Branche d activite', 'Branche'])
        col_region = _pick_col(df.columns, ['Région', 'Region'])
        col_emplois = _pick_col(df.columns, ['Emplois générés', 'Emplois generes', 'Emplois', 'Effectif'])
        col_annee = _pick_col(df.columns, ['Année', 'Annee', 'Année source', 'Annee source'])

        def safe(row, col):
            if not col:
                return None
            v = row.get(col)
            if pd.isna(v):
                return None
            v = str(v).strip()
            return v or None

        def safe_int(row, col):
            if not col:
                return None
            v = row.get(col)
            if pd.isna(v):
                return None
            try:
                return int(float(v))
            except Exception:
                return None

        if not (col_branche and col_region and col_emplois and col_annee):
            raise ValueError(
                "Colonnes requises introuvables. Attendu: Branche d'activité, Région, Emplois générés, Année."
            )

        rows_to_create = []
        for idx, row in df.iterrows():
            try:
                rows_to_create.append(
                    BesoinMinistere(
                        branche_activite=safe(row, col_branche) or 'Inconnu',
                        region=normalize_region(safe(row, col_region)),
                        annee=safe_int(row, col_annee) or 0,
                        emplois_generes=safe_int(row, col_emplois) or 0,
                    )
                )
            except Exception as e:
                errors.append(f"Ligne {idx + 2}: {e}")

        # Remplacer la table par la nouvelle base importée
        BesoinMinistere.objects.all().delete()
        BesoinMinistere.objects.bulk_create(rows_to_create, batch_size=1000)

        success = len(rows_to_create)
        self.stdout.write(self.style.SUCCESS(f"{success} lignes importees (ministere)"))
        if errors:
            for err in errors[:10]:
                self.stdout.write(self.style.ERROR(err))

