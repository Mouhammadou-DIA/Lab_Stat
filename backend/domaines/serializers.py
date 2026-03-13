from rest_framework import serializers
from .models import Domaine, Filiere, SousFiliere


class DomaineSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Domaine
        fields = ['id_dom', 'nom']


class FiliereSerializer(serializers.ModelSerializer):
    domaine = DomaineSerializer(read_only=True)

    class Meta:
        model  = Filiere
        fields = ['id_f', 'nom', 'domaine']


class SousFiliereSerializer(serializers.ModelSerializer):
    filiere = FiliereSerializer(read_only=True)

    class Meta:
        model  = SousFiliere
        fields = ['id_sf', 'nom', 'filiere']