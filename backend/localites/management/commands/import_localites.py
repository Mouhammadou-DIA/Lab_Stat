import pandas as pd
from django.core.management.base import BaseCommand
from localites.models import Region, Departement, Commune

class Command(BaseCommand):
    help = 'Importe les localités depuis Excel'

    def add_arguments(self, parser):
        parser.add_argument('filepath', type=str)

    def handle(self, *args, **options):
        df = pd.read_excel(options['filepath'])
        
        for _, row in df.iterrows():
            # Région
            region, _ = Region.objects.get_or_create(
                nom=row['Region']
            )
            # Département
            departement, _ = Departement.objects.get_or_create(
                nom=row['Departement'],
                region=region
            )
            # Commune
            Commune.objects.get_or_create(
                id_commune=row['id_commune'],
                defaults={
                    'nom': row['Commune'],
                    'departement': departement
                }
            )
        self.stdout.write(self.style.SUCCESS(' Localités importées !'))