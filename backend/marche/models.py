from django.db import models
from localites.models import Commune

class MarcheTravail(models.Model):
    commune = models.OneToOneField(Commune, on_delete=models.CASCADE, related_name='marche_travail')
    taux_neet = models.FloatField(help_text="% jeunes sans emploi ni formation")
    taux_emploi = models.FloatField(help_text="% population en emploi")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Marché du travail"

    def __str__(self):
        return f"{self.commune} - NEET: {self.taux_neet}%"

