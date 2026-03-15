"""
URL configuration for backend project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework import permissions
from drf_yasg.views import get_schema_view
from drf_yasg import openapi

from localites.views import RegionViewSet, DepartementViewSet, CommuneViewSet
from domaines.views import DomaineViewSet, FiliereViewSet, SousFiliereViewSet
from offres.views import EtablissementViewSet, OffreFormationViewSet
from demandes.views import DemandeViewSet
from marche.views import MarcheTravailViewSet
from potentialites.views import PotentialiteViewSet

from rest_framework_simplejwt.views import TokenRefreshView
from accounts.views import CustomLoginView, MeView

# ── Swagger ──────────────────────────────────────────────────────────
schema_view = get_schema_view(
    openapi.Info(
        title="API Plateforme 3FPT",
        default_version='v1',
        description="API de la plateforme décisionnelle du 3FPT Sénégal",
        contact=openapi.Contact(email="contact@3fpt.sn"),
    ),
    public=True,
    permission_classes=[permissions.AllowAny],
)

# ── Router ───────────────────────────────────────────────────────────
router = DefaultRouter()
router.register('regions',        RegionViewSet)
router.register('departements',   DepartementViewSet)
router.register('communes',       CommuneViewSet)
router.register('domaines',       DomaineViewSet)
router.register('filieres',       FiliereViewSet)
router.register('sous-filieres',  SousFiliereViewSet)
router.register('etablissements', EtablissementViewSet)
router.register('offres',         OffreFormationViewSet)
router.register('demandes',       DemandeViewSet)
router.register('marche',         MarcheTravailViewSet)
router.register('potentialites',  PotentialiteViewSet)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include(router.urls)),
    path('api/stats/', include('stats.urls')),

    # Auth
    path('api/auth/login/',   CustomLoginView.as_view(),  name='login'),
    path('api/auth/', include('accounts.urls')),
    path('api/auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/auth/me/',      MeView.as_view(),           name='me'),

    

    # Swagger
    path('swagger/', schema_view.with_ui('swagger', cache_timeout=0), name='swagger-ui'),
    path('redoc/',   schema_view.with_ui('redoc',   cache_timeout=0), name='redoc'),
]