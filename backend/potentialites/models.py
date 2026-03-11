from django.db import models
from localites.models import Commune

class Potentialite(models.Model):
    commune = models.OneToOneField(Commune, on_delete=models.CASCADE, related_name='potentialite')
    potentiel_dominant = models.TextField(help_text="Ex: Commerce, services, TIC, finance...")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Potentialité"
        ordering = ['commune']

    def __str__(self):
        return f"{self.commune} - {self.potentiel_dominant[:50]}"

    @property
    def secteurs_liste(self):
        return [s.strip() for s in self.potentiel_dominant.split(',')]