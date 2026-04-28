from django.db import models


class BesoinMinistere(models.Model):
    branche_activite = models.CharField(max_length=300)
    region = models.CharField(max_length=100)
    emplois_generes = models.IntegerField(default=0)
    annee = models.IntegerField()

    class Meta:
        db_table = 'ministere_besoin'
        verbose_name = 'Base ministère'

    def __str__(self):
        return f"{self.branche_activite} — {self.region} ({self.annee})"

