from rest_framework import viewsets
from accounts.permissions import IsAnalyste
from .models import Domaine, Filiere, SousFiliere
from .serializers import DomaineSerializer, FiliereSerializer, SousFiliereSerializer


class DomaineViewSet(viewsets.ReadOnlyModelViewSet):
    queryset           = Domaine.objects.all()
    serializer_class   = DomaineSerializer
    permission_classes = [IsAnalyste]


class FiliereViewSet(viewsets.ReadOnlyModelViewSet):
    queryset           = Filiere.objects.select_related('domaine').all()
    serializer_class   = FiliereSerializer
    permission_classes = [IsAnalyste]
    filterset_fields   = ['domaine']


class SousFiliereViewSet(viewsets.ReadOnlyModelViewSet):
    queryset           = SousFiliere.objects.select_related('filiere__domaine').all()
    serializer_class   = SousFiliereSerializer
    permission_classes = [IsAnalyste]
    filterset_fields   = ['filiere', 'filiere__domaine']