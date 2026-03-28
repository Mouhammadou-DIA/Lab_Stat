from django.db import models

class BesoinRecrutement(models.Model):
    STATUT_CHOICES  = [('Actif', 'Actif'), ('Clôturé', 'Clôturé'), ('En attente', 'En attente')]
    PRIORITE_CHOICES = [('Haute', 'Haute'), ('Moyenne', 'Moyenne'), ('Basse', 'Basse')]

    code            = models.CharField(max_length=20, unique=True)
    region          = models.CharField(max_length=100)
    departement     = models.CharField(max_length=100)
    entreprise      = models.CharField(max_length=300)
    secteur         = models.CharField(max_length=200)
    intitule_poste  = models.CharField(max_length=300)
    filiere         = models.CharField(max_length=200, null=True, blank=True)
    sous_filiere    = models.CharField(max_length=200, null=True, blank=True)
    nbr_postes      = models.IntegerField(default=1)
    type_contrat    = models.CharField(max_length=50, null=True, blank=True)
    niveau_requis   = models.CharField(max_length=100, null=True, blank=True)
    experience_ans  = models.IntegerField(null=True, blank=True)
    salaire_min     = models.IntegerField(null=True, blank=True)
    salaire_max     = models.IntegerField(null=True, blank=True)
    delai_besoin    = models.CharField(max_length=100, null=True, blank=True)
    statut          = models.CharField(max_length=20, choices=STATUT_CHOICES, default='Actif')
    priorite        = models.CharField(max_length=10, choices=PRIORITE_CHOICES, default='Moyenne')
    date_saisie     = models.DateField(null=True, blank=True)
    observations    = models.TextField(null=True, blank=True)

    class Meta:
        db_table = 'recrutement_besoin'
        verbose_name = 'Besoin de recrutement'

    def __str__(self):
        return f"{self.code} — {self.intitule_poste} ({self.entreprise})"