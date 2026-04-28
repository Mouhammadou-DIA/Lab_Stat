from django.contrib import admin
from .models import BesoinMinistere


@admin.register(BesoinMinistere)
class BesoinMinistereAdmin(admin.ModelAdmin):
    list_display = (
        'branche_activite',
        'region',
        'emplois_generes',
        'annee',
    )
    search_fields = ('branche_activite', 'region')
    list_filter = ('annee', 'region')

