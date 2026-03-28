from django.db import models

class Domaine(models.Model):
    id_dom = models.IntegerField(primary_key=True)
    nom = models.CharField(max_length=200)

    class Meta:
        verbose_name = "Domaine"
        ordering = ['nom']

    def __str__(self):
        return self.nom


class Filiere(models.Model):
    id_f = models.IntegerField(primary_key=True)
    nom = models.CharField(max_length=200)
    domaine = models.ForeignKey(Domaine, on_delete=models.CASCADE, related_name='filieres')

    class Meta:
        verbose_name = "Filière"
        ordering = ['nom']
        unique_together = [['nom', 'domaine']]

    def __str__(self):
        return self.nom


class SousFiliere(models.Model):
    id_sf = models.IntegerField(primary_key=True)
    nom = models.CharField(max_length=200)
    filiere = models.ForeignKey(Filiere, on_delete=models.CASCADE, related_name='sous_filieres')

    class Meta:
        verbose_name = "Sous-filière"
        ordering = ['nom']
        unique_together = [['nom', 'filiere']]

    def __str__(self):
        return self.nom