from rest_framework import serializers
from .models import Potentialite
from localites.serializers import CommuneSerializer


class PotentialiteSerializer(serializers.ModelSerializer):
    commune       = CommuneSerializer(read_only=True)
    secteurs_liste = serializers.ReadOnlyField()

    class Meta:
        model  = Potentialite
        fields = ['id', 'commune', 'potentiel_dominant', 'secteurs_liste']