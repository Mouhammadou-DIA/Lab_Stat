from django.contrib import admin
from .models import Etablissement, OffreFormation


@admin.register(Etablissement)
class EtablissementAdmin(admin.ModelAdmin):
    list_display  = ['nom', 'commune', 'get_region', 'nb_offres']
    search_fields = ['nom']
    list_filter   = ['commune__departement__region']

    def get_region(self, obj):
        return obj.commune.departement.region
    get_region.short_description = "Région"

    def nb_offres(self, obj):
        return obj.offres.count()
    nb_offres.short_description = "Offres"


@admin.register(OffreFormation)
class OffreFormationAdmin(admin.ModelAdmin):
    list_display  = ['intitule', 'etablissement', 'filiere', 'duree', 'cout', 'produit']
    search_fields = ['intitule', 'etablissement__nom', 'code_offre']
    list_filter   = ['domaine', 'filiere', 'produit', 'commune__departement__region']