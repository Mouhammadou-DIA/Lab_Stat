from rest_framework import viewsets
from accounts.permissions import IsAnalyste
from .models import Etablissement, OffreFormation
from .serializers import EtablissementSerializer, OffreFormationSerializer


class EtablissementViewSet(viewsets.ReadOnlyModelViewSet):
    queryset           = Etablissement.objects.select_related('commune__departement__region').all()
    serializer_class   = EtablissementSerializer
    permission_classes = [IsAnalyste]
    filterset_fields   = ['commune', 'commune__departement__region']


class OffreFormationViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = OffreFormation.objects.select_related(
        'etablissement', 'commune', 'domaine', 'filiere', 'sous_filiere'
    ).all()
    serializer_class   = OffreFormationSerializer
    permission_classes = [IsAnalyste]
    filterset_fields   = ['domaine', 'filiere', 'produit', 'commune', 'commune__departement__region']