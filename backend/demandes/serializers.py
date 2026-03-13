from rest_framework import serializers
from .models import Demande
from localites.serializers import CommuneSerializer
from domaines.serializers import DomaineSerializer, FiliereSerializer, SousFiliereSerializer


class DemandeSerializer(serializers.ModelSerializer):
    domaine           = DomaineSerializer(read_only=True)
    filiere           = FiliereSerializer(read_only=True)
    sous_filiere      = SousFiliereSerializer(read_only=True)
    commune_residence = CommuneSerializer(read_only=True)

    class Meta:
        model  = Demande
        fields = [
            'id',
            'annee_source',
            'sigle_etablissement', 'nom_etablissement',
            'statut_etablissement', 'commune_etablissement',
            'domaine', 'filiere', 'sous_filiere',
            'libelle_formation', 'type_diplome', 'duree',
            'niv_form', 'niveau', 'classe',
            'cout1', 'cout2', 'cout3', 'niveau_requis',
            'labellisation', 'secteur',
            'genre', 'date_naissance', 'nationalite',
            'vulnerabilite', 'situation_professionnelle',
            'dernier_diplome', 'annee_diplome',
            'commune_residence',
        ]