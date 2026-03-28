import pandas as pd
import unicodedata
import re

from django.core.management.base import BaseCommand
from django.db import models
from offres.models import Etablissement, OffreFormation
from localites.models import Commune
from domaines.models import Domaine, Filiere, SousFiliere


class Command(BaseCommand):

    help = "Importer les offres depuis Excel"

    def add_arguments(self, parser):
        parser.add_argument("filepath", type=str)

    def normalize(self, text):
        if pd.isna(text):
            return ""
        text = str(text).strip()
        text = unicodedata.normalize("NFKD", text)
        text = text.encode("ascii", "ignore").decode("ascii")
        text = text.lower()
        text = re.sub(r"\s+", " ", text)
        return text

    def handle(self, *args, **options):

        filepath = options["filepath"]
        df = pd.read_excel(filepath)

        domaines = {
            self.normalize(d.nom): d
            for d in Domaine.objects.all()
        }
        filieres = {
            (self.normalize(f.nom), f.domaine_id): f
            for f in Filiere.objects.select_related("domaine").all()
        }
        sous_filieres = {
            (self.normalize(sf.nom), sf.filiere_id): sf
            for sf in SousFiliere.objects.select_related("filiere").all()
        }
        etablissements = {}

        success = 0
        errors  = []

        for idx, row in df.iterrows():
            try:
                commune = Commune.objects.get(id_commune=row["id_commune"])

                domaine_nom = self.normalize(row["Domaine"])
                filiere_nom = self.normalize(row["Filière"])
                sous_nom    = self.normalize(row["Sous-filière"])

                # DOMAINE
                if domaine_nom not in domaines:
                    prochain_id = (Domaine.objects.aggregate(
                        max_id=models.Max("id_dom"))["max_id"] or 0) + 1
                    domaine = Domaine.objects.create(
                        id_dom=prochain_id,
                        nom=str(row["Domaine"]).strip()
                    )
                    domaines[domaine_nom] = domaine
                    self.stdout.write(f"Domaine cree : {row['Domaine']}")

                domaine = domaines[domaine_nom]

                # FILIERE
                filiere_key = (filiere_nom, domaine.pk)
                if filiere_key not in filieres:
                    prochain_id = (Filiere.objects.aggregate(
                        max_id=models.Max("id_f"))["max_id"] or 0) + 1
                    filiere = Filiere.objects.create(
                        id_f=prochain_id,
                        nom=str(row["Filière"]).strip(),
                        domaine=domaine
                    )
                    filieres[filiere_key] = filiere
                    self.stdout.write(f"Filiere creee : {row['Filière']}")

                filiere = filieres[filiere_key]

                # SOUS-FILIERE
                sous_key = (sous_nom, filiere.pk)
                if sous_key not in sous_filieres:
                    prochain_id = (SousFiliere.objects.aggregate(
                        max_id=models.Max("id_sf"))["max_id"] or 0) + 1
                    sous = SousFiliere.objects.create(
                        id_sf=prochain_id,
                        nom=str(row["Sous-filière"]).strip(),
                        filiere=filiere
                    )
                    sous_filieres[sous_key] = sous
                    self.stdout.write(f"Sous-filiere creee : {row['Sous-filière']}")

                sous = sous_filieres[sous_key]

                # ETABLISSEMENT
                etab_nom = str(row["Nom Etablissement"]).strip()
                if etab_nom not in etablissements:
                    etab, _ = Etablissement.objects.get_or_create(
                        nom=etab_nom,
                        defaults={"commune": commune}
                    )
                    etablissements[etab_nom] = etab

                etab = etablissements[etab_nom]

                # OFFRE
                OffreFormation.objects.get_or_create(
                    code_offre=str(row["code Offre"]).strip(),
                    defaults={
                        "commune"         : commune,
                        "etablissement"   : etab,
                        "domaine"         : domaine,
                        "filiere"         : filiere,
                        "sous_filiere"    : sous,
                        "intitule"        : str(row["Intitulé Offre de formation"]).strip(),
                        "duree"           : str(row["Durée"]).strip(),
                        "cout"            : row["Cout formation"] if pd.notna(row["Cout formation"]) else None,
                        "description"     : str(row["description"]).strip() if pd.notna(row["description"]) else "",
                        "niveau_requis"   : str(row["niveau_requis"]).strip() if pd.notna(row["niveau_requis"]) else "",
                        "effectif_attendu": int(row["effectif_attendu"]) if pd.notna(row["effectif_attendu"]) else 0,
                        "horaire"         : str(row["horaire"]).strip() if pd.notna(row["horaire"]) else "",
                        "produit"         : str(row["Produit"]).strip() if pd.notna(row["Produit"]) else "",
                    }
                )
                success += 1

            except Exception as e:
                errors.append(f"Ligne {idx + 2} : {str(e)}")

        self.stdout.write(self.style.SUCCESS(f"{success} offres importees"))

        if errors:
            self.stdout.write(self.style.WARNING(f"{len(errors)} erreurs"))
            for err in errors:
                self.stdout.write(self.style.WARNING(err))
        else:
            self.stdout.write(self.style.SUCCESS("Aucune erreur"))