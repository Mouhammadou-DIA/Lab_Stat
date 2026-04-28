from rest_framework import serializers
from .models import BesoinMinistere


class BesoinMinistereSerializer(serializers.ModelSerializer):
    class Meta:
        model = BesoinMinistere
        fields = [
            'id',
            'branche_activite',
            'region',
            'emplois_generes',
            'annee',
        ]

