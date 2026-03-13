from rest_framework import serializers
from .models import MarcheTravail
from localites.serializers import CommuneSerializer


class MarcheTravailSerializer(serializers.ModelSerializer):
    commune = CommuneSerializer(read_only=True)

    class Meta:
        model  = MarcheTravail
        fields = ['id', 'commune', 'taux_neet', 'taux_emploi']