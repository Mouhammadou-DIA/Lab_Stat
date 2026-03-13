from django.contrib import admin
from .models import Demande


@admin.register(Demande)
class DemandeAdmin(admin.ModelAdmin):
    list_display  = [
        'nom_etablissement', 'filiere', 'domaine',
        'genre', 'nationalite', 'niv_form', 'annee_source'
    ]
    search_fields = [
        'nom_etablissement', 'sigle_etablissement', 'libelle_formation'
    ]
    list_filter   = [
        'genre', 'domaine', 'filiere', 'niv_form',
        'annee_source', 'nationalite', 'situation_professionnelle',
        'secteur'
    ]