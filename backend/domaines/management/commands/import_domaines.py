import pandas as pd
from django.core.management.base import BaseCommand
from domaines.models import Domaine, Filiere, SousFiliere

class Command(BaseCommand):
    help = 'Importe les domaines depuis Excel'

    def add_arguments(self, parser):
        parser.add_argument('filepath', type=str)

    def handle(self, *args, **options):
        df = pd.read_excel(options['filepath'])

        for _, row in df.iterrows():
            # Domaine
            domaine, _ = Domaine.objects.get_or_create(
                id_dom=row['id_dom'],
                defaults={'nom': row['Domaine']}
            )
            # Filière
            filiere, _ = Filiere.objects.get_or_create(
                id_f=row['id_f'],
                defaults={
                    'nom': row['filiere'],
                    'domaine': domaine
                }
            )
            # Sous-filière
            SousFiliere.objects.get_or_create(
                id_sf=row['id_sf'],
                defaults={
                    'nom': row['sous filière'],
                    'filiere': filiere
                }
            )
        self.stdout.write(self.style.SUCCESS(' Domaines importés !'))