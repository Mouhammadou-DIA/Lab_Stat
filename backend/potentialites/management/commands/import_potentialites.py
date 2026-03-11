import pandas as pd
from django.core.management.base import BaseCommand
from potentialites.models import Potentialite
from localites.models import Commune

class Command(BaseCommand):
    help = 'Importe les potentialités depuis Excel'

    def add_arguments(self, parser):
        parser.add_argument('filepath', type=str)

    def handle(self, *args, **options):
        df = pd.read_excel(options['filepath'])
        errors = []

        for _, row in df.iterrows():
            try:
                commune = Commune.objects.get(id_commune=row['id_commune'])

                Potentialite.objects.get_or_create(
                    commune=commune,
                    defaults={
                        'potentiel_dominant': row['Potentiel Dominant'],
                    }
                )
            except Exception as e:
                errors.append(f"Ligne {_} : {e}")

        if errors:
            for err in errors:
                self.stdout.write(self.style.WARNING(err))
        self.stdout.write(self.style.SUCCESS(' Potentialités importées !'))