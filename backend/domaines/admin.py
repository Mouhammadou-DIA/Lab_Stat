from django.contrib import admin
from .models import Domaine, Filiere, SousFiliere


@admin.register(Domaine)
class DomaineAdmin(admin.ModelAdmin):
    list_display  = ['id_dom', 'nom', 'nb_filieres']
    search_fields = ['nom']

    def nb_filieres(self, obj):
        return obj.filieres.count()
    nb_filieres.short_description = "Filières"


@admin.register(Filiere)
class FiliereAdmin(admin.ModelAdmin):
    list_display  = ['id_f', 'nom', 'domaine', 'nb_sous_filieres']
    search_fields = ['nom']
    list_filter   = ['domaine']

    def nb_sous_filieres(self, obj):
        return obj.sous_filieres.count()
    nb_sous_filieres.short_description = "Sous-filières"


@admin.register(SousFiliere)
class SousFiliereAdmin(admin.ModelAdmin):
    list_display  = ['id_sf', 'nom', 'filiere', 'get_domaine']
    search_fields = ['nom']
    list_filter   = ['filiere__domaine']

    def get_domaine(self, obj):
        return obj.filiere.domaine
    get_domaine.short_description = "Domaine"