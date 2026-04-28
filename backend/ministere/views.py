from rest_framework import viewsets
from accounts.permissions import IsAnalyste
from .models import BesoinMinistere
from .serializers import BesoinMinistereSerializer


class BesoinMinistereViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = BesoinMinistere.objects.all()
    serializer_class = BesoinMinistereSerializer
    permission_classes = [IsAnalyste]
    filterset_fields = [
        'region',
        'branche_activite',
        'annee',
    ]

