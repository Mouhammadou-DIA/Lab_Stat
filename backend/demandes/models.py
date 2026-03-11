from django.db import models
from localites.models import Commune
from domaines.models import Domaine, Filiere, SousFiliere


class Demande(models.Model):

    annee_source = models.CharField(max_length=20, blank=True, null=True)

    # ── Etablissement (texte car pas de FK fiable) ──────────────────────
    sigle_etablissement   = models.CharField(max_length=100, blank=True, null=True)
    nom_etablissement     = models.CharField(max_length=300, blank=True, null=True)
    statut_etablissement  = models.CharField(max_length=50,  blank=True, null=True)
    adresse_etablissement = models.CharField(max_length=300, blank=True, null=True)
    commune_etablissement = models.ForeignKey(
        Commune, on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='demandes_etablissement'
    )

    # ── Formation (FK vers tables existantes) ───────────────────────────
    domaine      = models.ForeignKey(
        Domaine, on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='demandes'
    )
    filiere      = models.ForeignKey(
        Filiere, on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='demandes'
    )
    sous_filiere = models.ForeignKey(
        SousFiliere, on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='demandes'
    )

    # ── Infos formation propres à la demande ────────────────────────────
    libelle_formation = models.CharField(max_length=500, blank=True, null=True)
    # ^ diplôme précis ex: "BTS Commerce International" — 2172 modalités

    type_diplome  = models.CharField(max_length=200, blank=True, null=True)
    niv_form      = models.CharField(max_length=50,  blank=True, null=True)
    # ^ niveau du diplôme : CAP < BEP < BT < BTS < Licence...

    niveau        = models.CharField(max_length=200, blank=True, null=True)
    # ^ niveau requis à l'entrée : BAC / BFEM / Licence 2...

    classe        = models.CharField(max_length=20,  blank=True, null=True)
    cout1         = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    cout2         = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    cout3         = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    niveau_requis = models.CharField(max_length=200, blank=True, null=True)
    labellisation = models.CharField(max_length=200, blank=True, null=True)
    secteur       = models.CharField(max_length=100, blank=True, null=True)
    # ^ secteur économique : Primaire / Secondaire / Tertiaire / Artisanat / Santé

    # ── Demandeur ────────────────────────────────────────────────────────
    genre                     = models.CharField(max_length=20,  blank=True, null=True)
    date_naissance            = models.DateField(null=True, blank=True)
    nationalite               = models.CharField(max_length=100, blank=True, null=True)
    vulnerabilite             = models.CharField(max_length=200, blank=True, null=True)
    situation_professionnelle = models.CharField(max_length=200, blank=True, null=True)
    dernier_diplome           = models.CharField(max_length=200, blank=True, null=True)
    annee_diplome             = models.CharField(max_length=10,  blank=True, null=True)
    duree = models.CharField(max_length=50, blank=True, null=True)
    commune_residence         = models.ForeignKey(
        Commune, on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='demandes_residence'
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Demande"
        verbose_name_plural = "Demandes"

    def __str__(self):
        return f"{self.nom_etablissement} — {self.filiere} — {self.genre}"