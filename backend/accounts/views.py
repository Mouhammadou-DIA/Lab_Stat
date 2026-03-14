from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import CustomTokenObtainPairSerializer, UserSerializer
from rest_framework import generics
from .models import User
from .permissions import IsAdmin


class CustomLoginView(TokenObtainPairView):
    """
    POST /api/auth/login/
    Body : { "email": "...", "password": "..." }
    """
    serializer_class = CustomTokenObtainPairSerializer


class MeView(APIView):
    """
    GET /api/auth/me/
    Retourne les infos de l'utilisateur connecté.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


class UserListCreateView(generics.ListCreateAPIView):
    queryset           = User.objects.all().order_by('last_name')
    serializer_class   = UserSerializer
    permission_classes = [IsAdmin]