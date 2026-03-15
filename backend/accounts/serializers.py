from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import User


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Ajoute les infos utilisateur dans la réponse du login.
    """
    def validate(self, attrs):
        data = super().validate(attrs)
        data['user'] = {
            'id'        : self.user.id,
            'email'     : self.user.email,
            'full_name' : self.user.full_name,
            'role'      : self.user.role,
            'region'    : self.user.region.nom if self.user.region else None,
        }
        return data


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model  = User
        fields = ['id', 'email', 'first_name', 'last_name', 'role', 'full_name', 'is_active', 'password']
        extra_kwargs = {'password': {'write_only': True}}

    def create(self, validated_data):
        password = validated_data.pop('password', None)
        user = super().create(validated_data)
        if password:
            user.set_password(password)
            user.save()
        return user