from rest_framework import viewsets
from accounts.permissions import IsAnalyste
from .models import Demande
from .serializers import DemandeSerializer


class DemandeViewSet(viewsets.ReadOnlyModelViewSet):
    queryset           = Demande.objects.all()
    serializer_class   = DemandeSerializer
    permission_classes = [IsAnalyste]
    filterset_fields   = [
        'sexe', 'annee_source', 'region', 'departement',
        'domaine', 'filiere', 'sous_filiere',
        'niv_form_dip', 'situation_professionnelle', 'vulnerabilite',
    ]
