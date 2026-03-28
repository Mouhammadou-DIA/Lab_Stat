from rest_framework import serializers
from .models import BesoinRecrutement


class BesoinRecrutementSerializer(serializers.ModelSerializer):
    class Meta:
        model  = BesoinRecrutement
        fields = [
            'id', 'code', 'region', 'departement', 'entreprise', 'secteur',
            'intitule_poste', 'filiere', 'sous_filiere', 'nbr_postes',
            'type_contrat', 'niveau_requis', 'experience_ans',
            'salaire_min', 'salaire_max', 'delai_besoin',
            'statut', 'priorite', 'date_saisie', 'observations',
        ]
