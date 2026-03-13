from rest_framework import viewsets
from .models import MarcheTravail
from .serializers import MarcheTravailSerializer


class MarcheTravailViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = MarcheTravail.objects.select_related(
        'commune__departement__region'
    ).all()
    serializer_class = MarcheTravailSerializer
    filterset_fields = ['commune', 'commune__departement__region']