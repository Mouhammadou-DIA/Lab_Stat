from django.contrib import admin
from .models import Region, Departement, Commune


@admin.register(Region)
class RegionAdmin(admin.ModelAdmin):
    list_display  = ['nom', 'nb_departements', 'nb_communes']
    search_fields = ['nom']

    def nb_departements(self, obj):
        return obj.departements.count()
    nb_departements.short_description = "Départements"

    def nb_communes(self, obj):
        return Commune.objects.filter(departement__region=obj).count()
    nb_communes.short_description = "Communes"


@admin.register(Departement)
class DepartementAdmin(admin.ModelAdmin):
    list_display  = ['nom', 'region', 'nb_communes']
    search_fields = ['nom']
    list_filter   = ['region']

    def nb_communes(self, obj):
        return obj.communes.count()
    nb_communes.short_description = "Communes"


@admin.register(Commune)
class CommuneAdmin(admin.ModelAdmin):
    list_display  = ['id_commune', 'nom', 'departement', 'get_region']
    search_fields = ['nom']
    list_filter   = ['departement__region']

    def get_region(self, obj):
        return obj.departement.region
    get_region.short_description = "Région"