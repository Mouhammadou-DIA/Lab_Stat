from rest_framework import viewsets
from .models import Potentialite
from .serializers import PotentialiteSerializer


class PotentialiteViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Potentialite.objects.select_related(
        'commune__departement__region'
    ).all()
    serializer_class = PotentialiteSerializer
    filterset_fields = ['commune', 'commune__departement__region']