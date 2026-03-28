import pandas as pd
from django.core.management.base import BaseCommand
from recrutement.models import BesoinRecrutement

class Command(BaseCommand):
    help = "Importer les besoins de recrutement"

    def add_arguments(self, parser):
        parser.add_argument("filepath", type=str)

    def handle(self, *args, **options):
        df = pd.read_excel(options["filepath"])
        success = 0; errors = []

        for idx, row in df.iterrows():
            try:
                def safe(col):
                    v = row.get(col)
                    if pd.isna(v): return None
                    return str(v).strip() or None

                def safe_int(col):
                    v = row.get(col)
                    if pd.isna(v): return None
                    try: return int(float(v))
                    except: return None

                BesoinRecrutement.objects.update_or_create(
                    code=str(row['ID']).strip(),
                    defaults={
                        'region':         safe('Région'),
                        'departement':    safe('Département'),
                        'entreprise':     safe('Entreprise'),
                        'secteur':        safe('Secteur'),
                        'intitule_poste': safe('Intitulé Poste'),
                        'filiere':        safe('Filière'),
                        'sous_filiere':   safe('Sous-Filière'),
                        'nbr_postes':     safe_int('Nbr Postes') or 1,
                        'type_contrat':   safe('Type Contrat'),
                        'niveau_requis':  safe('Niveau Requis'),
                        'experience_ans': safe_int('Expérience\n(ans)'),
                        'salaire_min':    safe_int('Salaire Min\n(FCFA)'),
                        'salaire_max':    safe_int('Salaire Max\n(FCFA)'),
                        'date_saisie':    safe('Date Saisie'),
                        'delai_besoin':   safe('Délai Besoin'),
                        'statut':         safe('Statut') or 'Actif',
                        'priorite':       safe('Priorité') or 'Moyenne',
                        'observations':   safe('Observations'),
                    }
                )
                success += 1
            except Exception as e:
                errors.append(f"Ligne {idx + 2}: {e}")

        self.stdout.write(self.style.SUCCESS(f"✓ {success} besoins importés"))
        if errors:
            for err in errors[:10]: self.stdout.write(self.style.ERROR(err))