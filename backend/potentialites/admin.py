from django.contrib import admin
from .models import Potentialite


@admin.register(Potentialite)
class PotentialiteAdmin(admin.ModelAdmin):
    list_display  = ['commune', 'get_region', 'get_departement', 'potentiel_dominant']
    search_fields = ['commune__nom', 'potentiel_dominant']
    list_filter   = ['commune__departement__region']

    def get_region(self, obj):
        return obj.commune.departement.region
    get_region.short_description = "Région"

    def get_departement(self, obj):
        return obj.commune.departement
    get_departement.short_description = "Département"