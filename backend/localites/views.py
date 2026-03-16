from rest_framework import viewsets
from django_filters.rest_framework import DjangoFilterBackend, FilterSet, CharFilter
from accounts.permissions import IsAnalyste
from .models import Region, Departement, Commune
from .serializers import RegionSerializer, DepartementSerializer, CommuneSerializer


class DepartementFilter(FilterSet):
    region     = CharFilter(field_name='region__id')
    region__nom = CharFilter(field_name='region__nom', lookup_expr='iexact')

    class Meta:
        model  = Departement
        fields = ['region', 'region__nom']


class CommuneFilter(FilterSet):
    departement      = CharFilter(field_name='departement__id')
    departement__nom = CharFilter(field_name='departement__nom', lookup_expr='iexact')
    region           = CharFilter(field_name='departement__region__id')
    region__nom      = CharFilter(field_name='departement__region__nom', lookup_expr='iexact')

    class Meta:
        model  = Commune
        fields = ['departement', 'departement__nom', 'region', 'region__nom']


class RegionViewSet(viewsets.ReadOnlyModelViewSet):
    queryset           = Region.objects.all()
    serializer_class   = RegionSerializer
    permission_classes = [IsAnalyste]


class DepartementViewSet(viewsets.ReadOnlyModelViewSet):
    queryset           = Departement.objects.select_related('region').all()
    serializer_class   = DepartementSerializer
    permission_classes = [IsAnalyste]
    filter_backends    = [DjangoFilterBackend]
    filterset_class    = DepartementFilter


class CommuneViewSet(viewsets.ReadOnlyModelViewSet):
    queryset           = Commune.objects.select_related('departement__region').all()
    serializer_class   = CommuneSerializer
    permission_classes = [IsAnalyste]
    filter_backends    = [DjangoFilterBackend]
    filterset_class    = CommuneFilter

