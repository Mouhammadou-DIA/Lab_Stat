from django.contrib import admin
from .models import Demande

@admin.register(Demande)
class DemandeAdmin(admin.ModelAdmin):
    list_display  = ['id', 'sexe', 'region', 'departement', 'filiere', 'annee_source']
    list_filter   = ['sexe', 'region', 'domaine', 'niv_form_dip', 'annee_source']
    search_fields = ['region', 'departement', 'commune', 'filiere', 'domaine']