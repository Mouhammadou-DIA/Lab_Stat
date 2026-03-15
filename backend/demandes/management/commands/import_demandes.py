import pandas as pd
import unicodedata
import re

from django.core.management.base import BaseCommand
from django.db import models
from demandes.models import Demande
from localites.models import Commune
from domaines.models import Domaine, Filiere, SousFiliere


class Command(BaseCommand):

    help = "Importer les demandes depuis Excel avec normalisation complete"

    def add_arguments(self, parser):
        parser.add_argument("filepath", type=str)

    # ─────────────────────────────────────────────
    # UTILITAIRES DE BASE
    # ─────────────────────────────────────────────

    def normalize(self, text):
        """
        Normalisation de base : supprime accents, met en minuscule,
        supprime espaces superflus.
        Utilise pour comparer les cles (domaine, filiere, sous_filiere...).
        """
        if pd.isna(text):
            return ""
        text = str(text).strip()
        text = unicodedata.normalize("NFKD", text)
        text = text.encode("ascii", "ignore").decode("ascii")
        text = text.lower()
        text = re.sub(r"\s+", " ", text)
        return text

    def safe_str(self, value):
        """Retourne None si NaN, sinon la valeur strippee."""
        if pd.isna(value):
            return None
        val = str(value).strip()
        return val if val else None

    def safe_decimal(self, value):
        """Retourne None si NaN ou non convertible en float."""
        if pd.isna(value):
            return None
        try:
            return float(str(value).replace(" ", "").replace(",", "."))
        except Exception:
            return None

    def safe_date(self, value):
        if pd.isna(value):
            return None
        try:
            result = pd.to_datetime(value, dayfirst=False, errors="coerce")
            if pd.isna(result):      # ← attrape le NaT
                return None
            return result.date()
        except Exception:
            return None

    def safe_int(self, value):
        """Retourne None si NaN ou non convertible en entier."""
        if pd.isna(value):
            return None
        try:
            return int(float(value))
        except Exception:
            return None

    # ─────────────────────────────────────────────
    # NORMALISATIONS METIER
    # ─────────────────────────────────────────────

    def normalize_genre(self, value):
        """
        FEMME / FEMININ / Féminin / F  → 'Femme'
        HOMME / MASCULIN / M           → 'Homme'
        """
        val = self.normalize(value)
        if val in ["femme", "feminin", "f"]:
            return "Femme"
        if val in ["homme", "masculin", "m"]:
            return "Homme"
        return None

    def normalize_nationalite(self, value):
        """
        Regroupe les ~200 variantes sales en quelques valeurs propres.
        Les numeros, phrases, noms de villes → None.
        """
        val = self.normalize(value)

        if not val or len(val) < 2:
            return None

        # Rejeter les valeurs qui ne sont clairement pas des nationalites
        mots_rejetes = [
            "emploi", "eligible", "le demandeur", "avoir", "qualification",
            "ras", "nationalite", "awag", "s2n", "5", "dakar", "bambey",
            "mbacke", "kaffrine", "kaolack", "gandiaye", "niodior",
            "sacre", "coeur"
        ]
        for mot in mots_rejetes:
            if mot in val:
                return None
        if val.replace(" ", "").isdigit():
            return None

        # Sénégalais (la grande majorité)
        if any(k in val for k in [
            "senegal", "senegai", "senegaise", "senegalis",
            "senegqlaise", "snegalaise", "snnegalaise",
            "senegalaise", "senegalais",
        ]) or val in ["sn", "sen", "s"]:
            return "Sénégalaise"

        # Autres nationalités
        TABLE = {
            "malien"        : "Malienne",
            "malienne"      : "Malienne",
            "guineen"       : "Guinéenne",
            "guineenne"     : "Guinéenne",
            "guin"          : "Guinéenne",
            "ivoirien"      : "Ivoirienne",
            "ivoirienne"    : "Ivoirienne",
            "camerounais"   : "Camerounaise",
            "camerounaise"  : "Camerounaise",
            "beninois"      : "Béninoise",
            "beninoise"     : "Béninoise",
            "mauritanien"   : "Mauritanienne",
            "mauritanienne" : "Mauritanienne",
            "togolais"      : "Togolaise",
            "togolaise"     : "Togolaise",
            "tchadien"      : "Tchadienne",
            "tchadienne"    : "Tchadienne",
            "centrafricain" : "Centrafricaine",
            "comorien"      : "Comorienne",
            "comorienne"    : "Comorienne",
            "congolais"     : "Congolaise",
            "congolaise"    : "Congolaise",
            "gabonais"      : "Gabonaise",
            "gabonaise"     : "Gabonaise",
            "nigerien"      : "Nigérienne",
            "nigerienne"    : "Nigérienne",
            "autre"         : "Autre",
        }
        for cle, valeur in TABLE.items():
            if cle in val:
                return valeur

        return None  # Valeur non identifiable → None

    def normalize_statut_etablissement(self, value):
        """
        PRIVE / Privé / 0 → 'Privé'
        PUBLIC / Public   → 'Public'
        """
        val = self.normalize(value)
        if val in ["prive", "0", "privé"]:
            return "Privé"
        if val in ["public"]:
            return "Public"
        return self.safe_str(value)

    def normalize_genre_acces(self, value):
        """Normalise le genre avec capitalize simple si inconnu."""
        val = self.normalize(value)
        if not val:
            return None
        return val.capitalize()

    def normalize_vulnerabilite(self, value):
        """
        Uniformise les valeurs de vulnérabilité.
        """
        val = self.normalize(value)
        if not val:
            return None

        TABLE = {
            "aucun"                        : "Aucune",
            "aucune"                       : "Aucune",
            "neet"                         : "Jeunes NEET",
            "jeunes femmes et hommes neet" : "Jeunes NEET",
            "handicap moteur"              : "Handicap moteur",
            "handicap visuel"              : "Handicap visuel",
            "handicap (visuel"             : "Handicap (visuel et/ou physique)",
            "handicap"                     : "Handicap",
            "detenu"                       : "Détenus",
            "ex-detenu"                    : "Ex-détenus",
            "orphelin"                     : "Orphelins",
            "migrant"                      : "Migrants de retour",
            "sinistre"                     : "Sinistrés",
            "daara"                        : "Pensionnaires des daaras",
            "apprenti"                     : "Apprentis ateliers traditionnels",
            "jeunes femmes meres"          : "Jeunes mères NEET",
            "frontali"                     : "Jeunes NEET zones frontalières",
        }
        for cle, valeur in TABLE.items():
            if cle in val:
                return valeur

        return self.safe_str(value)

    def normalize_situation_pro(self, value):
        """
        Regroupe les ~13 variantes en 6 catégories propres.
        """
        val = self.normalize(value)
        if not val:
            return None

        en_emploi      = "en emploi" in val
        sans_emploi    = "sans emploi" in val
        avec_qualif    = "avec qualification" in val
        sans_qualif    = "sans qualification" in val

        if en_emploi and avec_qualif:
            return "En emploi - Avec qualification"
        if en_emploi and sans_qualif:
            return "En emploi - Sans qualification"
        if sans_emploi and avec_qualif:
            return "Sans emploi - Avec qualification"
        if sans_emploi and sans_qualif:
            return "Sans emploi - Sans qualification"
        if en_emploi:
            return "En emploi"
        if sans_emploi:
            return "Sans emploi"
        if avec_qualif:
            return "Avec qualification"
        if sans_qualif:
            return "Sans qualification"

        return self.safe_str(value)

    def normalize_labellisation(self, value):
        """
        Uniformise les niveaux de labellisation 3FPT.
        """
        val = self.normalize(value)
        if not val:
            return None
        if "niveau 1" in val:
            return "Labellisé niveau 1"
        if "niveau 2" in val:
            return "Labellisé niveau 2"
        if "niveau 3" in val:
            return "Labellisé niveau 3"
        if "processus" in val:
            return "En processus de labellisation"
        if "reserve" in val or "réserve" in val:
            return "Évalué sous réserve"
        if "non favorable" in val:
            return "Évalué : non favorable"
        if "hors" in val:
            return "Hors processus"
        return self.safe_str(value)

    # ─────────────────────────────────────────────
    # COMMANDE PRINCIPALE
    # ─────────────────────────────────────────────

    def handle(self, *args, **options):

        filepath = options["filepath"]
        self.stdout.write(f"Chargement du fichier : {filepath}")
        df = pd.read_excel(filepath)
        self.stdout.write(f"Base chargee : {len(df)} lignes")

        # ── Chargement en memoire avec cles normalisees ──────────────────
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
        communes = {
            c.id_commune: c
            for c in Commune.objects.all()
        }

        success      = 0
        errors       = []
        created_dom  = 0
        created_fil  = 0
        created_sf   = 0
        batch        = []
        BATCH_SIZE   = 500

        for idx, row in df.iterrows():
            try:
                # ── COMMUNES ─────────────────────────────────────────────
                id_etab      = self.safe_int(row.get("id_commune_etablissement"))
                id_res       = self.safe_int(row.get("id_commune_residence"))
                commune_etab = communes.get(id_etab) if id_etab else None
                commune_res  = communes.get(id_res)  if id_res  else None

                # ── DOMAINE ──────────────────────────────────────────────
                domaine     = None
                domaine_nom = self.normalize(row.get("domaine", ""))
                if domaine_nom:
                    if domaine_nom not in domaines:
                        prochain_id = (
                            Domaine.objects.aggregate(max_id=models.Max("id_dom"))["max_id"] or 0
                        ) + 1
                        d = Domaine.objects.create(
                            id_dom=prochain_id,
                            nom=str(row["domaine"]).strip()
                        )
                        domaines[domaine_nom] = d
                        created_dom += 1
                    domaine = domaines[domaine_nom]

                # ── FILIERE ──────────────────────────────────────────────
                filiere     = None
                filiere_nom = self.normalize(row.get("filiere", ""))
                if filiere_nom and domaine:
                    filiere_key = (filiere_nom, domaine.pk)
                    if filiere_key not in filieres:
                        prochain_id = (
                            Filiere.objects.aggregate(max_id=models.Max("id_f"))["max_id"] or 0
                        ) + 1
                        f = Filiere.objects.create(
                            id_f=prochain_id,
                            nom=str(row["filiere"]).strip(),
                            domaine=domaine
                        )
                        filieres[filiere_key] = f
                        created_fil += 1
                    filiere = filieres[filiere_key]

                # ── SOUS-FILIERE ─────────────────────────────────────────
                sous     = None
                sous_nom = self.normalize(row.get("sous_filiere", ""))
                if sous_nom and filiere:
                    sous_key = (sous_nom, filiere.pk)
                    if sous_key not in sous_filieres:
                        prochain_id = (
                            SousFiliere.objects.aggregate(max_id=models.Max("id_sf"))["max_id"] or 0
                        ) + 1
                        sf = SousFiliere.objects.create(
                            id_sf=prochain_id,
                            nom=str(row["sous_filiere"]).strip(),
                            filiere=filiere
                        )
                        sous_filieres[sous_key] = sf
                        created_sf += 1
                    sous = sous_filieres[sous_key]

                # ── AJOUT AU BATCH ───────────────────────────────────────
                batch.append(Demande(
                    annee_source              = self.safe_str(row.get("annee_source")),
                    sigle_etablissement       = self.safe_str(row.get("sigle_etablissement")),
                    nom_etablissement         = self.safe_str(row.get("nom_etablissement")),
                    statut_etablissement      = self.normalize_statut_etablissement(row.get("statut_etablissement")),
                    adresse_etablissement     = self.safe_str(row.get("adresse_etablissement")),
                    commune_etablissement     = commune_etab,
                    libelle_formation         = self.safe_str(row.get("libelle_formation")),
                    type_diplome              = self.safe_str(row.get("type_diplome")),
                    duree                     = self.safe_str(row.get("duree")),
                    niveau                    = self.safe_str(row.get("niveau")),
                    niv_form                  = self.safe_str(row.get("niv_form")),
                    classe                    = self.safe_str(row.get("classe")),
                    cout1                     = self.safe_decimal(row.get("cout1")),
                    cout2                     = self.safe_decimal(row.get("cout2")),
                    cout3                     = self.safe_decimal(row.get("cout3")),
                    niveau_requis             = self.safe_str(row.get("niveau_requis")),
                    filiere                   = filiere,
                    sous_filiere              = sous,
                    secteur                   = self.safe_str(row.get("secteur")),
                    domaine                   = domaine,
                    labellisation             = self.normalize_labellisation(row.get("labellisation")),
                    genre                     = self.normalize_genre(row.get("genre")),
                    date_naissance            = self.safe_date(row.get("date_naissance")),
                    nationalite               = self.normalize_nationalite(row.get("nationalite")),
                    vulnerabilite             = self.normalize_vulnerabilite(row.get("vulnerabilite")),
                    situation_professionnelle = self.normalize_situation_pro(row.get("situation_professionnelle")),
                    dernier_diplome           = self.safe_str(row.get("dernier_diplome")),
                    annee_diplome             = self.safe_str(row.get("annee_diplome")),
                    commune_residence         = commune_res,
                ))

                # ── INSERT par batch de 500 ──────────────────────────────
                if len(batch) >= BATCH_SIZE:
                    Demande.objects.bulk_create(batch, ignore_conflicts=True)
                    success += len(batch)
                    batch = []
                    self.stdout.write(f"  {success} / {len(df)} importées...")

            except Exception as e:
                errors.append(f"Ligne {idx + 2} : {str(e)}")

        # ── Flush du dernier batch ───────────────────────────────────────
        if batch:
            Demande.objects.bulk_create(batch, ignore_conflicts=True)
            success += len(batch)

        # ── RAPPORT FINAL ────────────────────────────────────────────────
        self.stdout.write("")
        self.stdout.write("=" * 50)
        self.stdout.write(self.style.SUCCESS(f"  {success} demandes importees"))
        if created_dom:
            self.stdout.write(self.style.WARNING(f"  {created_dom} domaines crees"))
        if created_fil:
            self.stdout.write(self.style.WARNING(f"  {created_fil} filieres creees"))
        if created_sf:
            self.stdout.write(self.style.WARNING(f"  {created_sf} sous-filieres creees"))
        self.stdout.write("=" * 50)

        if errors:
            self.stdout.write(self.style.ERROR(f"\n{len(errors)} erreurs :"))
            for err in errors[:20]:
                self.stdout.write(self.style.ERROR(f"  {err}"))
            if len(errors) > 20:
                self.stdout.write(self.style.ERROR(f"  ... et {len(errors) - 20} autres"))
        else:
            self.stdout.write(self.style.SUCCESS("  Aucune erreur !"))