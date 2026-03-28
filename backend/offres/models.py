from django.db import models
from localites.models import Commune
from domaines.models import Domaine, Filiere, SousFiliere

class Etablissement(models.Model):
    nom = models.CharField(max_length=300)
    commune = models.ForeignKey(Commune, on_delete=models.CASCADE, related_name='etablissements')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Établissement"
        ordering = ['nom']

    def __str__(self):
        return self.nom


class OffreFormation(models.Model):
    id = models.AutoField(primary_key=True)
    commune = models.ForeignKey(Commune, on_delete=models.CASCADE, related_name='offres')
    etablissement = models.ForeignKey(Etablissement, on_delete=models.CASCADE, related_name='offres')
    domaine = models.ForeignKey(Domaine, on_delete=models.CASCADE, related_name='offres')
    filiere = models.ForeignKey(Filiere, on_delete=models.CASCADE, related_name='offres')
    sous_filiere = models.ForeignKey(SousFiliere, on_delete=models.CASCADE, related_name='offres')
    code_offre = models.CharField(max_length=100, unique=True)
    intitule = models.CharField(max_length=300)
    duree = models.CharField(max_length=50)
    cout = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    description = models.TextField(blank=True, default='')
    niveau_requis = models.CharField(max_length=200, blank=True)
    effectif_attendu = models.IntegerField(default=0, null=True, blank=True)
    horaire = models.CharField(max_length=100, blank=True)
    produit = models.CharField(max_length=50, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Offre de formation"
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['commune'],     name='offre_commune_idx'),
            models.Index(fields=['filiere'],     name='offre_filiere_idx'),
            models.Index(fields=['domaine'],     name='offre_domaine_idx'),
        ]

    def __str__(self):
        return f"{self.intitule} - {self.etablissement}"