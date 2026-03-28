from django.db import models

class Region(models.Model):
    nom = models.CharField(max_length=100, unique=True)

    class Meta:
        verbose_name = "Région"
        ordering = ['nom']

    def __str__(self):
        return self.nom


class Departement(models.Model):
    nom = models.CharField(max_length=100)
    region = models.ForeignKey(Region, on_delete=models.CASCADE, related_name='departements')

    class Meta:
        verbose_name = "Département"
        ordering = ['nom']
        unique_together = [['nom', 'region']]

    def __str__(self):
        return self.nom


class Commune(models.Model):
    id_commune = models.IntegerField(primary_key=True)
    nom = models.CharField(max_length=100)
    departement = models.ForeignKey(Departement, on_delete=models.CASCADE, related_name='communes')

    class Meta:
        verbose_name = "Commune"
        ordering = ['nom']

    def __str__(self):
        return self.nom