from django.db import models
from localites.models import Commune

class Demande(models.Model):
    SEXE_CHOICES = [('MASCULIN', 'Masculin'), ('FÉMININ', 'Féminin')]

    id               = models.IntegerField(primary_key=True)
    sexe             = models.CharField(max_length=20, choices=SEXE_CHOICES, null=True, blank=True)
    annee_naissance  = models.IntegerField(null=True, blank=True)
    region           = models.CharField(max_length=100, null=True, blank=True)
    departement      = models.CharField(max_length=100, null=True, blank=True)
    commune          = models.CharField(max_length=200, null=True, blank=True)
    dernier_diplome  = models.CharField(max_length=200, null=True, blank=True)
    annee_diplome    = models.CharField(max_length=10, null=True, blank=True)
    situation_professionnelle = models.CharField(max_length=200, null=True, blank=True)
    vulnerabilite    = models.CharField(max_length=200, null=True, blank=True)
    domaine          = models.CharField(max_length=200, null=True, blank=True)
    filiere          = models.CharField(max_length=200, null=True, blank=True)
    sous_filiere     = models.CharField(max_length=200, null=True, blank=True)
    niv_form_dip     = models.CharField(max_length=50, null=True, blank=True)
    annee_source     = models.CharField(max_length=20, null=True, blank=True)
    effectif         = models.IntegerField(default=1)

    class Meta:
        db_table = 'demandes_demande'
        verbose_name = 'Demande'
        indexes = [
            models.Index(fields=['region'],       name='demande_region_idx'),
            models.Index(fields=['filiere'],      name='demande_filiere_idx'),
            models.Index(fields=['annee_source'], name='demande_annee_idx'),
            models.Index(fields=['sexe'],         name='demande_sexe_idx'),
        ]

    def __str__(self):
        return f"{self.sexe} — {self.filiere} ({self.region})"