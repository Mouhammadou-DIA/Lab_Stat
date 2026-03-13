from rest_framework import serializers
from .models import Region, Departement, Commune


class RegionSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Region
        fields = ['id', 'nom']


class DepartementSerializer(serializers.ModelSerializer):
    region = RegionSerializer(read_only=True)

    class Meta:
        model  = Departement
        fields = ['id', 'nom', 'region']


class CommuneSerializer(serializers.ModelSerializer):
    departement = DepartementSerializer(read_only=True)

    class Meta:
        model  = Commune
        fields = ['id_commune', 'nom', 'departement']