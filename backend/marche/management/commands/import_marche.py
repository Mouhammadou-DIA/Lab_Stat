import pandas as pd
from django.core.management.base import BaseCommand
from marche.models import MarcheTravail
from localites.models import Commune

class Command(BaseCommand):
    help = 'Importe les données marché du travail depuis Excel'

    def add_arguments(self, parser):
        parser.add_argument('filepath', type=str)

    def handle(self, *args, **options):
        df = pd.read_excel(options['filepath'])
        errors = []

        for _, row in df.iterrows():
            try:
                commune = Commune.objects.get(id_commune=row['id_commune'])

                MarcheTravail.objects.get_or_create(
                    commune=commune,
                    defaults={
                        'taux_neet': float(row['%neet']) if pd.notna(row['%neet']) else 0.0,
                        'taux_emploi': float(row['%emploi']) if pd.notna(row['%emploi']) else 0.0,
                    }
                )
            except Exception as e:
                errors.append(f"Ligne {_} : {e}")

        if errors:
            for err in errors:
                self.stdout.write(self.style.WARNING(err))
        self.stdout.write(self.style.SUCCESS(' Marché du travail importé !'))