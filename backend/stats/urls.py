from django.urls import path
from . import views
 
urlpatterns = [
    path('kpis/',          views.KPIsView.as_view(),              name='stats-kpis'),
    path('demandes/',      views.DemandesStatsView.as_view(),      name='stats-demandes'),
    path('offres/',        views.OffresStatsView.as_view(),        name='stats-offres'),
    path('marche/',        views.MarcheStatsView.as_view(),        name='stats-marche'),
    path('potentialites/', views.PotentialitesStatsView.as_view(), name='stats-potentialites'),
    path('recrutement/',   views.RecrutementStatsView.as_view(),   name='stats-recrutement'),
    path('ministere/',     views.MinistereStatsView.as_view(),     name='stats-ministere'),
    path('matching/',      views.MatchingView.as_view(),           name='stats-matching'),
]