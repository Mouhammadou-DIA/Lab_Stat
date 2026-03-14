from rest_framework import viewsets
from accounts.permissions import IsAnalyste
from .models import Demande
from .serializers import DemandeSerializer


class DemandeViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Demande.objects.select_related(
        'domaine', 'filiere', 'sous_filiere',
        'commune_etablissement', 'commune_residence'
    ).all()
    serializer_class   = DemandeSerializer
    permission_classes = [IsAnalyste]
    filterset_fields   = [
        'genre', 'annee_source', 'domaine', 'filiere',
        'niv_form', 'secteur', 'nationalite',
        'situation_professionnelle', 'vulnerabilite',
        'commune_residence', 'commune_residence__departement__region',
    ]