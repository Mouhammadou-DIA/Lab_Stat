from rest_framework import serializers
from .models import Etablissement, OffreFormation
from localites.serializers import CommuneSerializer
from domaines.serializers import DomaineSerializer, FiliereSerializer, SousFiliereSerializer


class EtablissementSerializer(serializers.ModelSerializer):
    commune = CommuneSerializer(read_only=True)

    class Meta:
        model  = Etablissement
        fields = ['id', 'nom', 'commune']


class OffreFormationSerializer(serializers.ModelSerializer):
    etablissement = EtablissementSerializer(read_only=True)
    domaine       = DomaineSerializer(read_only=True)
    filiere       = FiliereSerializer(read_only=True)
    sous_filiere  = SousFiliereSerializer(read_only=True)

    class Meta:
        model  = OffreFormation
        fields = [
            'id', 'code_offre', 'intitule', 'duree', 'cout',
            'niveau_requis', 'effectif_attendu', 'horaire', 'produit',
            'etablissement', 'domaine', 'filiere', 'sous_filiere',
        ]