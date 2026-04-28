"""
stats/views.py — Endpoints analytiques dashboard 3FPT
"""
from django.db.models import Count, Avg, Q, Min, Max, Sum
from rest_framework.views import APIView
from rest_framework.response import Response

from demandes.models      import Demande
from offres.models        import OffreFormation, Etablissement
from marche.models        import MarcheTravail
from potentialites.models import Potentialite
from recrutement.models   import BesoinRecrutement
from ministere.models     import BesoinMinistere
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
            'taux_neet_moyen'     : round(marche_qs.aggregate(avg=Avg('taux_neet'))['avg'] or 0, 4),
            'taux_emploi_moyen'   : round(marche_qs.aggregate(avg=Avg('taux_emploi'))['avg'] or 0, 4),
            'communes_critiques'  : marche_qs.filter(taux_neet__gte=0.60).count(),
            'communes_elevees'    : marche_qs.filter(taux_neet__gte=0.40, taux_neet__lt=0.60).count(),
        })


class DemandesStatsView(APIView):
    """GET /api/stats/demandes/"""
    permission_classes = [IsAnalyste]

    def get(self, request):
        qs = Demande.objects.all()

        annee      = request.query_params.get('annee_source')
        domaine    = request.query_params.get('domaine')
        region     = request.query_params.get('region')
        departement = request.query_params.get('departement')
        commune    = request.query_params.get('commune')
        sexe       = request.query_params.get('sexe')

        if annee:
            qs = qs.filter(annee_source=annee)
        if domaine:
            qs = qs.filter(domaine__iexact=domaine)
        if region:
            qs = qs.filter(region__iexact=region)
        if departement:
            qs = qs.filter(departement__iexact=departement)
        if commune:
            qs = qs.filter(commune__iexact=commune)
        if sexe:
            qs = qs.filter(sexe=sexe)

        par_genre = [
            {'genre': r['sexe'], 'count': r['count']}
            for r in qs.filter(sexe__isnull=False).exclude(sexe='')
                       .values('sexe').annotate(count=Count('id')).order_by('-count')
        ]

        par_domaine = [
            {'domaine': r['domaine'], 'count': r['count']}
            for r in qs.filter(domaine__isnull=False).exclude(domaine='')
                       .values('domaine').annotate(count=Count('id')).order_by('-count')[:15]
        ]

        par_filiere = [
            {'filiere': r['filiere'], 'count': r['count']}
            for r in qs.filter(filiere__isnull=False).exclude(filiere='')
                       .values('filiere').annotate(count=Count('id')).order_by('-count')[:15]
        ]

        par_niveau = [
            {'niv_form_dip': r['niv_form_dip'], 'count': r['count']}
            for r in qs.filter(niv_form_dip__isnull=False).exclude(niv_form_dip='')
                       .values('niv_form_dip').annotate(count=Count('id')).order_by('-count')
        ]

        par_vulnerabilite = [
            {'vulnerabilite': r['vulnerabilite'], 'count': r['count']}
            for r in qs.filter(vulnerabilite__isnull=False).exclude(vulnerabilite='')
                       .values('vulnerabilite').annotate(count=Count('id')).order_by('-count')[:10]
        ]

        par_situation = [
            {'situation_professionnelle': r['situation_professionnelle'], 'count': r['count']}
            for r in qs.filter(situation_professionnelle__isnull=False).exclude(situation_professionnelle='')
                       .values('situation_professionnelle').annotate(count=Count('id')).order_by('-count')
        ]

        par_region = [
            {'region': r['region'], 'count': r['count']}
            for r in qs.filter(region__isnull=False).exclude(region='')
                       .values('region').annotate(count=Count('id')).order_by('-count')
        ]

        par_commune = [
            {'commune': r['commune'], 'departement': r['departement'], 'region': r['region'], 'count': r['count']}
            for r in qs.filter(commune__isnull=False).exclude(commune='')
                       .values('commune', 'departement', 'region')
                       .annotate(count=Count('id')).order_by('-count')[:20]
        ]

        par_annee = [
            {'annee_source': r['annee_source'], 'count': r['count']}
            for r in qs.filter(annee_source__isnull=False).exclude(annee_source='')
                       .values('annee_source').annotate(count=Count('id')).order_by('annee_source')
        ]

        par_diplome = [
            {'dernier_diplome': r['dernier_diplome'], 'count': r['count']}
            for r in qs.filter(dernier_diplome__isnull=False).exclude(dernier_diplome='')
                       .values('dernier_diplome').annotate(count=Count('id')).order_by('-count')[:10]
        ]

        return Response({
            'total'            : qs.count(),
            'par_genre'        : par_genre,
            'par_domaine'      : par_domaine,
            'par_filiere'      : par_filiere,
            'par_niveau'       : par_niveau,
            'par_vulnerabilite': par_vulnerabilite,
            'par_situation'    : par_situation,
            'par_region'       : par_region,
            'par_commune'      : par_commune,
            'par_annee'        : par_annee,
            'par_diplome'      : par_diplome,
        })


class OffresStatsView(APIView):
    """GET /api/stats/offres/"""
    permission_classes = [IsAnalyste]

    def get(self, request):
        qs = OffreFormation.objects.all()

        domaine     = request.query_params.get('domaine')
        produit     = request.query_params.get('produit')
        region      = request.query_params.get('region')
        departement = request.query_params.get('departement')
        commune     = request.query_params.get('commune')

        if domaine:
            qs = qs.filter(domaine__nom__iexact=domaine)
        if produit:
            qs = qs.filter(produit=produit)
        if region:
            qs = qs.filter(commune__departement__region__nom__iexact=region)
        if departement:
            qs = qs.filter(commune__departement__nom__iexact=departement)
        if commune:
            qs = qs.filter(commune__nom__iexact=commune)

        par_domaine = [
            {'domaine': r['domaine__nom'], 'count': r['count']}
            for r in qs.filter(domaine__isnull=False)
                       .values('domaine__nom').annotate(count=Count('id')).order_by('-count')
        ]

        par_filiere = [
            {'filiere': r['filiere__nom'], 'count': r['count']}
            for r in qs.filter(filiere__isnull=False)
                       .values('filiere__nom').annotate(count=Count('id')).order_by('-count')[:15]
        ]

        par_produit = [
            {'produit': r['produit'], 'count': r['count']}
            for r in qs.exclude(produit='').values('produit').annotate(count=Count('id')).order_by('-count')
        ]

        par_duree = [
            {'duree': r['duree'], 'count': r['count']}
            for r in qs.filter(duree__isnull=False).exclude(duree='')
                       .values('duree').annotate(count=Count('id')).order_by('-count')
        ]

        par_commune = [
            {'commune': r['commune__nom'], 'region': r['commune__departement__region__nom'], 'count': r['count']}
            for r in qs.values('commune__nom', 'commune__departement__region__nom')
                       .annotate(count=Count('id')).order_by('-count')[:20]
        ]

        par_region = [
            {'region': r['commune__departement__region__nom'], 'count': r['count']}
            for r in qs.values('commune__departement__region__nom')
                       .annotate(count=Count('id')).order_by('-count')
        ]

        par_etablissement = [
            {'etablissement': r['etablissement__nom'], 'count': r['count']}
            for r in qs.values('etablissement__nom').annotate(count=Count('id')).order_by('-count')[:15]
        ]

        cout_par_domaine = [
            {'domaine': r['domaine__nom'], 'cout_moyen': round(r['cout_moyen'] or 0, 0)}
            for r in qs.filter(domaine__isnull=False, cout__isnull=False)
                       .values('domaine__nom').annotate(cout_moyen=Avg('cout')).order_by('-cout_moyen')[:10]
        ]

        return Response({
            'total'            : qs.count(),
            'par_domaine'      : par_domaine,
            'par_filiere'      : par_filiere,
            'par_produit'      : par_produit,
            'par_duree'        : par_duree,
            'par_commune'      : par_commune,
            'par_region'       : par_region,
            'par_etablissement': par_etablissement,
            'cout_par_domaine' : cout_par_domaine,
        })


class MarcheStatsView(APIView):
    """GET /api/stats/marche/"""
    permission_classes = [IsAnalyste]

    def get(self, request):
        qs = MarcheTravail.objects.select_related('commune__departement__region').all()

        region      = request.query_params.get('region')
        departement = request.query_params.get('departement')
        commune     = request.query_params.get('commune')

        if region:
            qs = qs.filter(commune__departement__region__nom__iexact=region)
        if departement:
            qs = qs.filter(commune__departement__nom__iexact=departement)
        if commune:
            qs = qs.filter(commune__nom__iexact=commune)

        toutes_communes = list(
            qs.values(
                'commune__id_commune', 'commune__nom',
                'commune__departement__nom',
                'commune__departement__region__nom',
                'taux_neet', 'taux_emploi',
            ).order_by('-taux_neet')
        )

        par_region = list(
            qs.values('commune__departement__region__nom')
              .annotate(
                  neet_moyen=Avg('taux_neet'),
                  emploi_moyen=Avg('taux_emploi'),
                  nb_communes=Count('id'),
              ).order_by('-neet_moyen')
        )

        top_neet = list(
            qs.values(
                'commune__id_commune', 'commune__nom',
                'commune__departement__region__nom',
                'taux_neet', 'taux_emploi',
            ).order_by('-taux_neet')[:20]
        )

        top_emploi = list(
            qs.values(
                'commune__id_commune', 'commune__nom',
                'commune__departement__region__nom',
                'taux_neet', 'taux_emploi',
            ).order_by('-taux_emploi')[:20]
        )

        distribution = {
            'critique': qs.filter(taux_neet__gte=0.60).count(),
            'eleve':    qs.filter(taux_neet__gte=0.40, taux_neet__lt=0.60).count(),
            'modere':   qs.filter(taux_neet__gte=0.20, taux_neet__lt=0.40).count(),
            'faible':   qs.filter(taux_neet__lt=0.20).count(),
        }

        agg = qs.aggregate(
            avg_neet=Avg('taux_neet'),
            avg_emploi=Avg('taux_emploi'),
            min_neet=Min('taux_neet'),
            max_neet=Max('taux_neet'),
        )

        return Response({
            'total'            : qs.count(),
            'taux_neet_moyen'  : round(agg['avg_neet'] or 0, 4),
            'taux_emploi_moyen': round(agg['avg_emploi'] or 0, 4),
            'neet_min'         : agg['min_neet'],
            'neet_max'         : agg['max_neet'],
            'distribution'     : distribution,
            'toutes_communes'  : toutes_communes,
            'par_region'       : par_region,
            'top_neet'         : top_neet,
            'top_emploi'       : top_emploi,
        })


class PotentialitesStatsView(APIView):
    """GET /api/stats/potentialites/"""
    permission_classes = [IsAnalyste]

    def get(self, request):
        qs = Potentialite.objects.select_related('commune__departement__region').all()

        region = request.query_params.get('region')
        if region:
            qs = qs.filter(commune__departement__region__nom__iexact=region)

        toutes = list(
            qs.values(
                'commune__id_commune', 'commune__nom',
                'commune__departement__nom',
                'commune__departement__region__nom',
                'potentiel_dominant',
            )
        )

        secteur_counts = {}
        for p in qs:
            for s in p.secteurs_liste:
                s = s.strip()
                if s:
                    secteur_counts[s] = secteur_counts.get(s, 0) + 1

        top_secteurs = sorted(
            [{'secteur': k, 'total': v} for k, v in secteur_counts.items()],
            key=lambda x: x['total'], reverse=True
        )

        par_region = list(
            qs.values('commune__departement__region__nom')
              .annotate(nb_communes=Count('id')).order_by('-nb_communes')
        )

        return Response({
            'total'       : qs.count(),
            'top_secteurs': top_secteurs[:20],
            'par_region'  : par_region,
            'toutes'      : toutes,
        })


class RecrutementStatsView(APIView):
    """GET /api/stats/recrutement/"""
    permission_classes = [IsAnalyste]

    def get(self, request):
        qs = BesoinRecrutement.objects.all()

        region      = request.query_params.get('region')
        departement = request.query_params.get('departement')
        secteur     = request.query_params.get('secteur')

        if region:
            qs = qs.filter(region__iexact=region)
        if departement:
            qs = qs.filter(departement__iexact=departement)
        if secteur:
            qs = qs.filter(secteur__iexact=secteur)

        par_region = [
            {'region': r['region'], 'count': r['count'], 'total_postes': r['total_postes']}
            for r in qs.filter(region__isnull=False).exclude(region='')
                       .values('region')
                       .annotate(count=Count('id'), total_postes=Sum('emplois_generes'))
                       .order_by('-total_postes')
        ]

        par_secteur = [
            {'secteur': r['secteur'], 'count': r['count'], 'total_postes': r['total_postes']}
            for r in qs.filter(secteur__isnull=False).exclude(secteur='')
                       .values('secteur')
                       .annotate(count=Count('id'), total_postes=Sum('nbr_postes'))
                       .order_by('-total_postes')[:15]
        ]

        par_filiere = [
            {'filiere': r['filiere'], 'count': r['count'], 'total_postes': r['total_postes']}
            for r in qs.filter(filiere__isnull=False).exclude(filiere='')
                       .values('filiere')
                       .annotate(count=Count('id'), total_postes=Sum('nbr_postes'))
                       .order_by('-total_postes')[:15]
        ]

        par_priorite = [
            {'priorite': r['priorite'], 'count': r['count']}
            for r in qs.values('priorite').annotate(count=Count('id')).order_by('-count')
        ]

        par_contrat = [
            {'type_contrat': r['type_contrat'], 'count': r['count']}
            for r in qs.filter(type_contrat__isnull=False).exclude(type_contrat='')
                       .values('type_contrat').annotate(count=Count('id')).order_by('-count')
        ]

        agg = qs.aggregate(
            total_postes=Sum('nbr_postes'),
            salaire_moyen_min=Avg('salaire_min'),
            salaire_moyen_max=Avg('salaire_max'),
        )

        return Response({
            'total'             : qs.count(),
            'total_postes'      : agg['total_postes'] or 0,
            'salaire_moyen_min' : round(agg['salaire_moyen_min'] or 0, 0),
            'salaire_moyen_max' : round(agg['salaire_moyen_max'] or 0, 0),
            'par_region'        : par_region,
            'par_secteur'       : par_secteur,
            'par_filiere'       : par_filiere,
            'par_priorite'      : par_priorite,
            'par_contrat'       : par_contrat,
        })


class MinistereStatsView(APIView):
    """GET /api/stats/ministere/"""
    permission_classes = [IsAnalyste]

    def get(self, request):
        qs = BesoinMinistere.objects.all()

        region = request.query_params.get('region')
        branche_activite = request.query_params.get('branche_activite')
        annee = request.query_params.get('annee')

        if region:
            qs = qs.filter(region__iexact=region)
        if branche_activite:
            qs = qs.filter(branche_activite__iexact=branche_activite)
        if annee:
            qs = qs.filter(annee=annee)

        par_region = [
            {'region': r['region'], 'count': r['count'], 'total_emplois': r['total_emplois']}
            for r in qs.filter(region__isnull=False).exclude(region='')
                       .values('region')
                       .annotate(count=Count('id'), total_emplois=Sum('emplois_generes'))
                       .order_by('-total_emplois')
        ]

        par_branche = [
            {'branche_activite': r['branche_activite'], 'count': r['count'], 'total_emplois': r['total_emplois']}
            for r in qs.filter(branche_activite__isnull=False).exclude(branche_activite='')
                       .values('branche_activite')
                       .annotate(count=Count('id'), total_emplois=Sum('emplois_generes'))
                       .order_by('-total_emplois')[:15]
        ]

        par_annee = [
            {'annee': r['annee'], 'total_emplois': r['total_emplois']}
            for r in qs.values('annee')
                       .annotate(total_emplois=Sum('emplois_generes'))
                       .order_by('annee')
        ]

        agg = qs.aggregate(
            total_emplois=Sum('emplois_generes'),
        )

        return Response({
            'total': qs.count(),
            'total_emplois': agg['total_emplois'] or 0,
            'par_region': par_region,
            'par_branche': par_branche,
            'par_annee': par_annee,
        })


class MatchingView(APIView):
    """GET /api/stats/matching/"""
    permission_classes = [IsAnalyste]

    def get(self, request):
        region = request.query_params.get('region')

        dem_qs = Demande.objects.filter(filiere__isnull=False).exclude(filiere='')
        off_qs = OffreFormation.objects.filter(filiere__isnull=False)

        if region:
            dem_qs = dem_qs.filter(region__iexact=region)
            off_qs = off_qs.filter(commune__departement__region__nom__iexact=region)

        dem_filiere = dict(dem_qs.values_list('filiere').annotate(total=Count('id')))
        off_filiere = dict(off_qs.values_list('filiere__nom').annotate(total=Count('id')))

        toutes_filieres = set(dem_filiere) | set(off_filiere)

        gaps     = []
        tensions = []
        adequate = []

        for f in toutes_filieres:
            dem = dem_filiere.get(f, 0)
            off = off_filiere.get(f, 0)
            ratio = dem / off if off > 0 else None

            item = {'filiere': f, 'demande': dem, 'offre': off}

            if dem <= off:
                adequate.append(item)
            elif ratio is None or ratio > 2.0:
                gaps.append(item)
            else:
                tensions.append(item)

        gaps.sort(key=lambda x: x['demande'] - x['offre'], reverse=True)
        tensions.sort(key=lambda x: x['demande'] - x['offre'], reverse=True)
        adequate.sort(key=lambda x: x['offre'], reverse=True)

        total_dem_filieres = len(dem_filiere)
        couvertes = sum(1 for f in dem_filiere if f in off_filiere)
        score = round(couvertes / total_dem_filieres * 100) if total_dem_filieres else 0

        return Response({
            'score_adequation': score,
            'gaps'            : gaps[:30],
            'tensions'        : tensions[:20],
            'adequate'        : adequate[:20],
        })
