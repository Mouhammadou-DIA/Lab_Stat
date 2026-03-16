"""
stats/views.py
--------------
Endpoints analytiques pour le dashboard 3FPT.
Toutes les agrégations sont faites en base Django — pas de pagination nécessaire.
"""
from django.db.models import Count, Avg, Q, Min, Max
from rest_framework.views import APIView
from rest_framework.response import Response

from demandes.models      import Demande
from offres.models        import OffreFormation, Etablissement
from marche.models        import MarcheTravail
from potentialites.models import Potentialite
from localites.models     import Commune, Region, Departement
from accounts.permissions import IsAnalyste


class KPIsView(APIView):
    """GET /api/stats/kpis/"""
    permission_classes = [IsAnalyste]

    def get(self, request):
        marche_qs = MarcheTravail.objects.all()
        return Response({
            'total_demandes'      : Demande.objects.count(),
            'total_offres'        : OffreFormation.objects.count(),
            'total_etablissements': Etablissement.objects.count(),
            'total_communes'      : Commune.objects.count(),
            'total_regions'       : Region.objects.count(),
            'total_departements'  : Departement.objects.count(),
            'communes_avec_offre' : OffreFormation.objects.values('commune').distinct().count(),
            'communes_avec_marche': marche_qs.count(),
            'taux_neet_moyen'     : round(marche_qs.aggregate(avg=Avg('taux_neet'))['avg'] or 0, 2),
            'taux_emploi_moyen'   : round(marche_qs.aggregate(avg=Avg('taux_emploi'))['avg'] or 0, 2),
            'communes_critiques'  : marche_qs.filter(taux_neet__gte=60).count(),
            'communes_elevees'    : marche_qs.filter(taux_neet__gte=40, taux_neet__lt=60).count(),
        })


class DemandesStatsView(APIView):
    """GET /api/stats/demandes/"""
    permission_classes = [IsAnalyste]

    def get(self, request):
        qs = Demande.objects.all()

        # Filtres optionnels
        annee   = request.query_params.get('annee_source')
        domaine = request.query_params.get('domaine')
        region  = request.query_params.get('region')
        genre   = request.query_params.get('genre')

        if annee:
            qs = qs.filter(annee_source=annee)
        if domaine:
            qs = qs.filter(domaine_id=domaine)
        if region:
            qs = qs.filter(commune_residence__departement__region__nom__iexact=region)
        if genre:
            qs = qs.filter(genre=genre)

        # Par genre
        par_genre = list(
            qs.filter(genre__isnull=False)
              .exclude(genre='')
              .values('genre')
              .annotate(total=Count('id'))
              .order_by('-total')
        )

        # Par domaine top 15
        par_domaine = list(
            qs.filter(domaine__isnull=False)
              .values('domaine__id_dom', 'domaine__nom')
              .annotate(total=Count('id'))
              .order_by('-total')[:15]
        )

        # Par filière top 15
        par_filiere = list(
            qs.filter(filiere__isnull=False)
              .values('filiere__id_f', 'filiere__nom')
              .annotate(total=Count('id'))
              .order_by('-total')[:15]
        )

        # Par niveau de formation
        par_niveau = list(
            qs.filter(niv_form__isnull=False)
              .exclude(niv_form='')
              .values('niv_form')
              .annotate(total=Count('id'))
              .order_by('-total')
        )

        # Par secteur économique
        par_secteur = list(
            qs.filter(secteur__isnull=False)
              .exclude(secteur='')
              .values('secteur')
              .annotate(total=Count('id'))
              .order_by('-total')
        )

        # Par vulnérabilité top 10
        par_vulnerabilite = list(
            qs.filter(vulnerabilite__isnull=False)
              .exclude(vulnerabilite='')
              .values('vulnerabilite')
              .annotate(total=Count('id'))
              .order_by('-total')[:10]
        )

        # Par situation professionnelle
        par_situation = list(
            qs.filter(situation_professionnelle__isnull=False)
              .exclude(situation_professionnelle='')
              .values('situation_professionnelle')
              .annotate(total=Count('id'))
              .order_by('-total')
        )

        # Par région de résidence
        par_region = list(
            qs.filter(commune_residence__isnull=False)
              .values('commune_residence__departement__region__nom')
              .annotate(total=Count('id'))
              .order_by('-total')
        )

        # Par commune de résidence top 20
        par_commune = list(
            qs.filter(commune_residence__isnull=False)
              .values(
                  'commune_residence__id_commune',
                  'commune_residence__nom',
                  'commune_residence__departement__region__nom'
              )
              .annotate(total=Count('id'))
              .order_by('-total')[:20]
        )

        # Par année source
        par_annee = list(
            qs.filter(annee_source__isnull=False)
              .exclude(annee_source='')
              .values('annee_source')
              .annotate(total=Count('id'))
              .order_by('annee_source')
        )

        # Par type diplôme
        par_diplome = list(
            qs.filter(type_diplome__isnull=False)
              .exclude(type_diplome='')
              .values('type_diplome')
              .annotate(total=Count('id'))
              .order_by('-total')[:10]
        )

        # Nationalité top 10
        par_nationalite = list(
            qs.filter(nationalite__isnull=False)
              .exclude(nationalite='')
              .values('nationalite')
              .annotate(total=Count('id'))
              .order_by('-total')[:10]
        )

        return Response({
            'total'            : qs.count(),
            'par_genre'        : par_genre,
            'par_domaine'      : par_domaine,
            'par_filiere'      : par_filiere,
            'par_niveau'       : par_niveau,
            'par_secteur'      : par_secteur,
            'par_vulnerabilite': par_vulnerabilite,
            'par_situation'    : par_situation,
            'par_region'       : par_region,
            'par_commune'      : par_commune,
            'par_annee'        : par_annee,
            'par_diplome'      : par_diplome,
            'par_nationalite'  : par_nationalite,
        })


class OffresStatsView(APIView):
    """GET /api/stats/offres/"""
    permission_classes = [IsAnalyste]

    def get(self, request):
        qs = OffreFormation.objects.all()

        # Filtres optionnels
        domaine = request.query_params.get('domaine')
        produit = request.query_params.get('produit')
        region  = request.query_params.get('region')

        if domaine:
            qs = qs.filter(domaine_id=domaine)
        if produit:
            qs = qs.filter(produit=produit)
        if region:
            qs = qs.filter(commune__departement__region__nom__iexact=region)

        par_domaine = list(
            qs.filter(domaine__isnull=False)
              .values('domaine__id_dom', 'domaine__nom')
              .annotate(total=Count('id'))
              .order_by('-total')
        )

        par_filiere = list(
            qs.filter(filiere__isnull=False)
              .values('filiere__id_f', 'filiere__nom')
              .annotate(total=Count('id'))
              .order_by('-total')[:15]
        )

        par_produit = list(
            qs.exclude(produit='')
              .values('produit')
              .annotate(total=Count('id'))
              .order_by('-total')
        )

        par_duree = list(
            qs.filter(duree__isnull=False)
              .exclude(duree='')
              .values('duree')
              .annotate(total=Count('id'))
              .order_by('-total')
        )

        par_commune = list(
            qs.values(
                'commune__id_commune',
                'commune__nom',
                'commune__departement__region__nom'
            )
            .annotate(total=Count('id'))
            .order_by('-total')[:20]
        )

        par_region = list(
            qs.values('commune__departement__region__nom')
              .annotate(total=Count('id'))
              .order_by('-total')
        )

        par_etablissement = list(
            qs.values('etablissement__id', 'etablissement__nom')
              .annotate(total=Count('id'))
              .order_by('-total')[:15]
        )

        # Coût moyen par domaine
        cout_par_domaine = list(
            qs.filter(domaine__isnull=False, cout__isnull=False)
              .values('domaine__nom')
              .annotate(cout_moyen=Avg('cout'))
              .order_by('-cout_moyen')[:10]
        )

        return Response({
            'total'             : qs.count(),
            'par_domaine'       : par_domaine,
            'par_filiere'       : par_filiere,
            'par_produit'       : par_produit,
            'par_duree'         : par_duree,
            'par_commune'       : par_commune,
            'par_region'        : par_region,
            'par_etablissement' : par_etablissement,
            'cout_par_domaine'  : cout_par_domaine,
        })


class MarcheStatsView(APIView):
    """GET /api/stats/marche/"""
    permission_classes = [IsAnalyste]

    def get(self, request):
        qs = MarcheTravail.objects.select_related(
            'commune__departement__region'
        ).all()

        region = request.query_params.get('region')
        if region:
            qs = qs.filter(commune__departement__region__nom__iexact=region)

        # Toutes les communes avec leurs taux
        toutes_communes = list(
            qs.values(
                'commune__id_commune',
                'commune__nom',
                'commune__departement__nom',
                'commune__departement__region__nom',
                'taux_neet',
                'taux_emploi',
            ).order_by('-taux_neet')
        )

        # Stats par région
        par_region = list(
            qs.values('commune__departement__region__nom')
              .annotate(
                  neet_moyen=Avg('taux_neet'),
                  emploi_moyen=Avg('taux_emploi'),
                  nb_communes=Count('id'),
              )
              .order_by('-neet_moyen')
        )

        # Top 20 NEET
        top_neet = list(
            qs.values(
                'commune__id_commune',
                'commune__nom',
                'commune__departement__region__nom',
                'taux_neet',
                'taux_emploi',
            ).order_by('-taux_neet')[:20]
        )

        # Top 20 Emploi
        top_emploi = list(
            qs.values(
                'commune__id_commune',
                'commune__nom',
                'commune__departement__region__nom',
                'taux_neet',
                'taux_emploi',
            ).order_by('-taux_emploi')[:20]
        )

        # Distribution NEET par tranche
        distribution = {
            'critique': qs.filter(taux_neet__gte=60).count(),
            'eleve':    qs.filter(taux_neet__gte=40, taux_neet__lt=60).count(),
            'modere':   qs.filter(taux_neet__gte=20, taux_neet__lt=40).count(),
            'faible':   qs.filter(taux_neet__lt=20).count(),
        }

        return Response({
            'total'           : qs.count(),
            'neet_moyen'      : round(qs.aggregate(avg=Avg('taux_neet'))['avg'] or 0, 2),
            'emploi_moyen'    : round(qs.aggregate(avg=Avg('taux_emploi'))['avg'] or 0, 2),
            'neet_min'        : qs.aggregate(m=Min('taux_neet'))['m'],
            'neet_max'        : qs.aggregate(m=Max('taux_neet'))['m'],
            'distribution'    : distribution,
            'toutes_communes' : toutes_communes,
            'par_region'      : par_region,
            'top_neet'        : top_neet,
            'top_emploi'      : top_emploi,
        })


class PotentialitesStatsView(APIView):
    """GET /api/stats/potentialites/"""
    permission_classes = [IsAnalyste]

    def get(self, request):
        qs = Potentialite.objects.select_related(
            'commune__departement__region'
        ).all()

        region = request.query_params.get('region')
        if region:
            qs = qs.filter(commune__departement__region__nom__iexact=region)

        # Toutes les potentialités
        toutes = list(
            qs.values(
                'commune__id_commune',
                'commune__nom',
                'commune__departement__nom',
                'commune__departement__region__nom',
                'potentiel_dominant',
            )
        )

        # Compter les secteurs
        secteur_counts = {}
        for p in qs:
            for s in p.secteurs_liste:
                s = s.strip()
                if s:
                    secteur_counts[s] = secteur_counts.get(s, 0) + 1

        top_secteurs = sorted(
            [{'secteur': k, 'total': v} for k, v in secteur_counts.items()],
            key=lambda x: x['total'],
            reverse=True
        )

        # Par région
        par_region = list(
            qs.values('commune__departement__region__nom')
              .annotate(nb_communes=Count('id'))
              .order_by('-nb_communes')
        )

        return Response({
            'total'        : qs.count(),
            'top_secteurs' : top_secteurs[:20],
            'par_region'   : par_region,
            'toutes'       : toutes,
        })


class MatchingView(APIView):
    """GET /api/stats/matching/"""
    permission_classes = [IsAnalyste]

    def get(self, request):
        dem_filiere = dict(
            Demande.objects.filter(filiere__isnull=False)
                           .values_list('filiere__nom')
                           .annotate(total=Count('id'))
        )
        off_filiere = dict(
            OffreFormation.objects.filter(filiere__isnull=False)
                                  .values_list('filiere__nom')
                                  .annotate(total=Count('id'))
        )

        toutes_filieres = set(dem_filiere) | set(off_filiere)
        matching = []
        for f in toutes_filieres:
            dem = dem_filiere.get(f, 0)
            off = off_filiere.get(f, 0)
            gap = dem - off
            matching.append({
                'filiere' : f,
                'demandes': dem,
                'offres'  : off,
                'gap'     : gap,
                'tension' : round(dem / off, 2) if off > 0 else None,
            })

        matching.sort(key=lambda x: x['gap'], reverse=True)

        return Response({
            'total_filieres'    : len(matching),
            'filieres_deficit'  : [m for m in matching if m['gap'] > 0][:20],
            'filieres_surplus'  : [m for m in matching if m['gap'] < 0][:10],
            'matching'          : matching[:50],
        })
