from django.contrib import admin
from .models import MarcheTravail


@admin.register(MarcheTravail)
class MarcheTravailAdmin(admin.ModelAdmin):
    list_display  = ['commune', 'get_region', 'taux_neet', 'taux_emploi']
    search_fields = ['commune__nom']
    list_filter   = ['commune__departement__region']
    ordering      = ['-taux_neet']

    def get_region(self, obj):
        return obj.commune.departement.region
    get_region.short_description = "Région"
