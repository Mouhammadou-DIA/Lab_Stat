from rest_framework import viewsets
from accounts.permissions import IsAnalyste
from .models import BesoinRecrutement
from .serializers import BesoinRecrutementSerializer


class BesoinRecrutementViewSet(viewsets.ReadOnlyModelViewSet):
    queryset           = BesoinRecrutement.objects.all()
    serializer_class   = BesoinRecrutementSerializer
    permission_classes = [IsAnalyste]
    filterset_fields   = [
        'region', 'departement', 'secteur', 'filiere',
        'sous_filiere', 'statut', 'priorite', 'type_contrat',
    ]
