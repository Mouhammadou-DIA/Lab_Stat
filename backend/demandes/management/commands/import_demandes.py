import pandas as pd
from django.core.management.base import BaseCommand
from demandes.models import Demande

class Command(BaseCommand):
    help = "Importer les nouvelles demandes"

    def add_arguments(self, parser):
        parser.add_argument("filepath", type=str)
        parser.add_argument("--offset", type=int, default=0)

    def handle(self, *args, **options):
        filepath = options["filepath"]
        offset   = options["offset"]

        df_full = pd.read_excel(filepath)
        total   = len(df_full)
        df      = df_full.iloc[offset:].reset_index(drop=True)
        self.stdout.write(f"Démarrage ligne {offset} — {len(df)} lignes")

        # Mapping colonnes
        COL = {
            'sexe':                   'Sexe',
            'annee_naissance':        'Annee naissance',
            'region':                 'Région',
            'departement':            'Département',
            'commune':                'Commune',
            'dernier_diplome':        'Dernier Diplôme',
            'annee_diplome':          'Année du Dernier Diplôme',
            'situation_professionnelle': 'Situation Professionnelle',
            'vulnerabilite':          'Vulnérabilité',
            'domaine':                'Domaine',
            'filiere':                'Filière',
            'sous_filiere':           'Sous-Filière',
            'niv_form_dip':           'niv_form_dip',
            'annee_source':           'Année',
            'effectif':               'Effectif',
        }

        batch      = []
        success    = 0
        errors     = []
        BATCH_SIZE = 500

        for idx, row in df.iterrows():
            try:
                def safe(col):
                    v = row.get(COL.get(col, col))
                    if pd.isna(v): return None
                    return str(v).strip() or None

                def safe_int(col):
                    v = row.get(COL.get(col, col))
                    if pd.isna(v): return None
                    try: return int(float(v))
                    except: return None

                row_id = safe_int('effectif')  # On utilise l'id de la ligne
                # L'id vient de la colonne 'id' du fichier
                id_val = safe_int('id') if 'id' in df.columns else None

                batch.append(Demande(
                    id                      = id_val,
                    sexe                    = safe('sexe'),
                    annee_naissance         = safe_int('annee_naissance'),
                    region                  = safe('region'),
                    departement             = safe('departement'),
                    commune                 = safe('commune'),
                    dernier_diplome         = safe('dernier_diplome'),
                    annee_diplome           = safe('annee_diplome'),
                    situation_professionnelle = safe('situation_professionnelle'),
                    vulnerabilite           = safe('vulnerabilite'),
                    domaine                 = safe('domaine'),
                    filiere                 = safe('filiere'),
                    sous_filiere            = safe('sous_filiere'),
                    niv_form_dip            = safe('niv_form_dip'),
                    annee_source            = safe('annee_source'),
                    effectif                = safe_int('effectif') or 1,
                ))

                if len(batch) >= BATCH_SIZE:
                    Demande.objects.bulk_create(batch, ignore_conflicts=True)
                    success += len(batch); batch = []
                    self.stdout.write(f"  {offset + success} / {total} importées…")

            except Exception as e:
                errors.append(f"Ligne {offset + idx + 2}: {e}")

        if batch:
            Demande.objects.bulk_create(batch, ignore_conflicts=True)
            success += len(batch)

        self.stdout.write(self.style.SUCCESS(f"✓ {success} demandes importées"))
        if errors:
            for err in errors[:10]: self.stdout.write(self.style.ERROR(err))