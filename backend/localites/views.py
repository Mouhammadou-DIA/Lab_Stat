from rest_framework import viewsets
from accounts.permissions import IsAnalyste
from .models import Region, Departement, Commune
from .serializers import RegionSerializer, DepartementSerializer, CommuneSerializer


class RegionViewSet(viewsets.ReadOnlyModelViewSet):
    queryset           = Region.objects.all()
    serializer_class   = RegionSerializer
    permission_classes = [IsAnalyste]


class DepartementViewSet(viewsets.ReadOnlyModelViewSet):
    queryset           = Departement.objects.select_related('region').all()
    serializer_class   = DepartementSerializer
    permission_classes = [IsAnalyste]
    filterset_fields   = ['region']


class CommuneViewSet(viewsets.ReadOnlyModelViewSet):
    queryset           = Commune.objects.select_related('departement__region').all()
    serializer_class   = CommuneSerializer
    permission_classes = [IsAnalyste]
    filterset_fields   = ['departement', 'departement__region']