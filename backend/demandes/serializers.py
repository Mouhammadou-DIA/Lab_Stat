from rest_framework import serializers
from .models import Demande


class DemandeSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Demande
        fields = [
            'id', 'sexe', 'annee_naissance',
            'region', 'departement', 'commune',
            'dernier_diplome', 'annee_diplome',
            'situation_professionnelle', 'vulnerabilite',
            'domaine', 'filiere', 'sous_filiere',
            'niv_form_dip', 'annee_source', 'effectif',
        ]
