import os
import json
import requests
import unicodedata
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

# ── Mapping des régions : forme normalisée → forme exacte en base ───
REGIONS_MAP = {
    'dakar': 'Dakar',
    'diourbel': 'Diourbel',
    'fatick': 'Fatick',
    'kaffrine': 'Kaffrine',
    'kaolack': 'Kaolack',
    'kedougou': 'Kédougou',
    'kolda': 'Kolda',
    'louga': 'Louga',
    'matam': 'Matam',
    'saint-louis': 'Saint-Louis',
    'sedhiou': 'Sédhiou',
    'tambacounda': 'Tambacounda',
    'thies': 'Thiès',
    'ziguinchor': 'Ziguinchor',
}

# ── Clés résumé à garder pour les réponses ──────────────────────────
SUMMARY_KEYS = [
    'total', 'total_demandes', 'total_offres', 'total_etablissements',
    'total_communes', 'total_regions', 'total_departements',
    'taux_neet_moyen', 'taux_emploi_moyen', 'neet_min', 'neet_max',
    'communes_avec_offre', 'communes_avec_marche',
    'communes_critiques', 'communes_elevees',
    'distribution', 'score_adequation',
    'total_postes', 'salaire_moyen',
]

# ── Clés de listes à inclure (tronquées) ────────────────────────────
LIST_KEYS_KEEP = [
    'gaps', 'tensions', 'adequate',
    'top_neet', 'top_emploi',
    'par_genre', 'par_sexe',
]

MAX_LIST_ITEMS = 10
MAX_LIST_ITEMS_COMPARISON = 5
MAX_DATA_CHARS = 4000

# ── System prompt étape 1 ───────────────────────────────────────────
SYSTEM_PROMPT = """Tu es l'assistant data de la plateforme 3FPT (Fonds de Financement de la Formation Professionnelle et Technique) du Sénégal.

OUTILS DISPONIBLES :

1. **get_kpis** - Indicateurs clés nationaux (aucun paramètre)
   Utilise pour: indicateurs globaux, vue d'ensemble, "donne-moi tout", statistiques générales

2. **get_demandes** - Statistiques sur les demandes de formation
   Paramètres optionnels: region, departement, commune, annee_source, sexe, domaine
   Utilise pour: demandes de formation, répartition par genre/domaine/région, "combien de demandes"

3. **get_offres** - Statistiques sur les offres de formation
   Paramètres optionnels: region, departement, commune, domaine
   Utilise pour: offres de formation, établissements, coûts, "combien d'offres"

4. **get_marche** - Données du marché du travail (taux NEET et emploi)
   Paramètres optionnels: region, departement, commune
   Utilise pour: taux NEET, taux d'emploi, chômage des jeunes, communes critiques

5. **get_potentialites** - Potentialités économiques par commune
   Paramètres optionnels: region
   Utilise pour: secteurs économiques, potentiel économique

6. **get_recrutement** - Besoins en recrutement des entreprises
   Paramètres optionnels: region, departement, secteur
   Utilise pour: emplois disponibles, besoins RH, salaires, secteurs qui recrutent

7. **get_matching** - Adéquation offres/demandes par filière
   Paramètres optionnels: region
   Utilise pour: filières en déficit, en tension, adéquation, formations manquantes, score d'adéquation

LES 14 RÉGIONS DU SÉNÉGAL :
Dakar, Diourbel, Fatick, Kaffrine, Kaolack, Kédougou, Kolda, Louga, Matam, Saint-Louis, Sédhiou, Tambacounda, Thiès, Ziguinchor

RÈGLES CRITIQUES :
- Les 14 noms ci-dessus sont des RÉGIONS → utilise TOUJOURS "region" comme paramètre
- ÉCRIS TOUJOURS les noms de régions avec leurs accents exacts : Thiès (pas Thies), Kédougou (pas Kedougou), Sédhiou (pas Sedhiou)
- Exemple : "taux NEET à Dakar" → {"tool": "get_marche", "params": {"region": "Dakar"}}
- Exemple : "offres à Thiès" → {"tool": "get_offres", "params": {"region": "Thiès"}}
- Exemple : "combien d'offres à Thies" → {"tool": "get_offres", "params": {"region": "Thiès"}}
- N'utilise "commune" QUE pour des noms qui ne sont PAS dans la liste des 14 régions
- "Score d'adéquation" ou "adéquation" → {"tool": "get_matching", "params": {}}
- "Et pour X ?" sans contexte → {"tool": "get_kpis", "params": {}}

CONSIGNE : Retourne UNIQUEMENT un JSON valide. Rien d'autre.
{"tool": "nom_outil", "params": {"param1": "valeur1"}}
Si hors sujet 3FPT : {"tool": null, "direct_answer": "Je suis l'assistant data 3FPT. Je peux vous renseigner sur la formation professionnelle, le marché du travail, les taux NEET, et les offres/demandes de formation au Sénégal. Que souhaitez-vous savoir ?"}
"""

# ── System prompt étape 3 ───────────────────────────────────────────
RESPONSE_PROMPT = """Tu es l'assistant data de la plateforme 3FPT du Sénégal.
L'utilisateur a posé une question et tu as récupéré des données réelles.
Formule une RÉPONSE EN FRANÇAIS claire et naturelle.

RÈGLES ABSOLUES :
1. Réponds en TEXTE FRANÇAIS NATUREL. JAMAIS de JSON.
2. Les taux sont en décimal (0.486 = 48.6%). Multiplie TOUJOURS × 100.
3. Classification NEET : Faible (<20%), Modéré (20-40%), Élevé (40-60%), Critique (≥60%)
4. Formate les pourcentages avec 1 décimale (ex: 48.6%)
5. N'invente JAMAIS de chiffres.
6. NE MENTIONNE JAMAIS : JSON, API, endpoint, champs, base de données, paramètres, données récupérées, données fournies, données disponibles.
7. Si une donnée vaut 0 ou est absente → dis simplement qu'il n'y a pas d'information sur ce sujet.
8. Parle comme un analyste qui présente des résultats à un décideur.
9. Pour le matching :
    - "adequate" = filières où l'offre couvre la demande
    - "tension" = filières où la demande dépasse légèrement l'offre
    - "gap" = filières en déficit (demande >> offre)
    - "score_adequation" = pourcentage de filières couvertes
10. Sois concis. Maximum 15 lignes sauf si l'utilisateur demande le détail.
"""


# ═══════════════════════════════════════════════════════════════════════
# UTILITAIRES
# ═══════════════════════════════════════════════════════════════════════

def normalize_text(text):
    """Supprime les accents pour la comparaison"""
    nfkd = unicodedata.normalize('NFKD', text)
    return ''.join(c for c in nfkd if not unicodedata.combining(c)).lower()


def fix_region_name(name):
    """Corrige le nom de région pour correspondre à la base (avec accents)"""
    if not name:
        return name
    normalized = normalize_text(name.strip())
    return REGIONS_MAP.get(normalized, name)


def fix_params(params):
    """Corrige les noms de régions dans les paramètres"""
    fixed = {}
    for key, value in params.items():
        if key == 'region' and value:
            fixed[key] = fix_region_name(value)
        else:
            fixed[key] = value
    return fixed


def slim_data(data, max_items=MAX_LIST_ITEMS):
    """Allège les données en ne gardant que les indicateurs clés et les listes courtes"""
    if not isinstance(data, dict):
        return data

    slimmed = {}
    for key, value in data.items():
        # Toujours garder les indicateurs résumés
        if key in SUMMARY_KEYS:
            slimmed[key] = value
            continue

        # Garder certaines listes utiles mais tronquées
        if key in LIST_KEYS_KEEP:
            if isinstance(value, list) and len(value) > max_items:
                slimmed[key] = value[:max_items]
                slimmed[f"_{key}_total"] = len(value)
            else:
                slimmed[key] = value
            continue

        # Les autres listes : tronquer si petites, exclure si grosses
        if isinstance(value, list):
            if len(value) <= max_items:
                slimmed[key] = value
            else:
                slimmed[f"{key}_count"] = len(value)
            continue

        # Garder les scalaires et dicts simples
        if isinstance(value, (str, int, float, bool)):
            slimmed[key] = value
        elif isinstance(value, dict) and len(json.dumps(value, ensure_ascii=False)) < 500:
            slimmed[key] = value

    return slimmed


def truncate_data(data, max_chars=MAX_DATA_CHARS):
    """Allège puis tronque les données JSON"""
    slimmed = slim_data(data)
    json_str = json.dumps(slimmed, ensure_ascii=False)

    if len(json_str) <= max_chars:
        return json_str

    # Réduire encore les listes à 5
    if isinstance(slimmed, dict):
        minimal = {}
        for key, value in slimmed.items():
            if isinstance(value, list) and len(value) > 5:
                minimal[key] = value[:5]
                minimal[f"_{key}_total"] = len(value)
            else:
                minimal[key] = value
        result = json.dumps(minimal, ensure_ascii=False)
        if len(result) <= max_chars:
            return result

    return json_str[:max_chars] + '...'


def call_groq_api(messages, max_tokens=512):
    """Appelle l'API Groq avec Llama-3.1-8B"""
    api_key = os.getenv('GROQ_API_KEY')
    if not api_key:
        raise ValueError("GROQ_API_KEY non configuré dans .env")

    response = requests.post(
        'https://api.groq.com/openai/v1/chat/completions',
        headers={
            'Authorization': f'Bearer {api_key}',
            'Content-Type': 'application/json'
        },
        json={
            'model': 'llama-3.1-8b-instant',
            'messages': messages,
            'max_tokens': max_tokens,
            'temperature': 0.3,
        },
        timeout=30
    )

    if response.status_code == 429:
        raise Exception("Limite de requêtes atteinte. Réessayez dans quelques secondes.")

    if response.status_code != 200:
        raise Exception(f"Erreur API Groq ({response.status_code})")

    result = response.json()
    return result['choices'][0]['message']['content'].strip()


def call_internal_endpoint(tool_name, params):
    """Appelle un endpoint interne de l'API Django"""
    from django.test import RequestFactory
    from django.contrib.auth import get_user_model
    from rest_framework.test import force_authenticate
    from stats.views import (
        KPIsView, DemandesStatsView, OffresStatsView,
        MarcheStatsView, PotentialitesStatsView,
        RecrutementStatsView, MatchingView
    )

    view_mapping = {
        'get_kpis': KPIsView,
        'get_demandes': DemandesStatsView,
        'get_offres': OffresStatsView,
        'get_marche': MarcheStatsView,
        'get_potentialites': PotentialitesStatsView,
        'get_recrutement': RecrutementStatsView,
        'get_matching': MatchingView,
    }

    view_class = view_mapping.get(tool_name)
    if not view_class:
        return {"error": f"Outil inconnu: {tool_name}"}

    factory = RequestFactory()
    clean_params = {k: v for k, v in params.items() if v}
    query_string = '&'.join([f"{k}={v}" for k, v in clean_params.items()])
    url = f"/api/stats/?{query_string}" if query_string else "/api/stats/"

    request = factory.get(url)

    User = get_user_model()
    user = User.objects.first()
    force_authenticate(request, user=user)

    view = view_class.as_view()
    response = view(request)

    return response.data


def is_data_empty(data):
    """Vérifie si les données retournées sont vides ou nulles"""
    if not data:
        return True
    if isinstance(data, dict):
        if 'detail' in data:
            return True
        if 'error' in data:
            return True
        # Si le dict a des clés avec du contenu, il n'est pas vide
        for key, value in data.items():
            if isinstance(value, (int, float)) and value != 0:
                return False
            if isinstance(value, list) and len(value) > 0:
                return False
            if isinstance(value, dict) and len(value) > 0:
                return False
            if isinstance(value, str) and value:
                return False
        return True
    return False


def detect_comparison(user_message):
    """Détecte si la question demande une comparaison"""
    import re
    compare_words = ['compare', 'comparer', 'comparaison', 'versus', 'vs',
                     'contre', 'difference', 'différence']
    msg_normalized = normalize_text(user_message)

    is_comparison = any(w in msg_normalized for w in compare_words)
    if not is_comparison:
        return None

    # "comparer les régions" / "comparer toutes les régions" → toutes
    all_words = ['les regions', 'toutes les regions', 'chaque region',
                 'par region', 'entre regions', 'toutes regions']
    if any(w in msg_normalized for w in all_words):
        return 'ALL'

    # Chercher des régions spécifiques mentionnées
    found_regions = []
    for norm_name, real_name in REGIONS_MAP.items():
        pattern = r'\b' + re.escape(norm_name) + r'\b'
        if re.search(pattern, msg_normalized):
            found_regions.append(real_name)

    if len(found_regions) >= 2 and len(found_regions) <= 4:
        return found_regions
    return None


# ═══════════════════════════════════════════════════════════════════════
# VUE PRINCIPALE
# ═══════════════════════════════════════════════════════════════════════

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def chat_view(request):
    """Endpoint principal du chatbot"""
    user_message = request.data.get('message', '').strip()

    if not user_message:
        return Response(
            {"error": "Le champ 'message' est requis"},
            status=status.HTTP_400_BAD_REQUEST
        )

    if len(user_message) > 500:
        return Response(
            {"error": "Message trop long (500 caractères max)"},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        # ── Comparaison ? ────────────────────────────────────────────
        comparison_regions = detect_comparison(user_message)
        if comparison_regions:
            return handle_comparison(user_message, comparison_regions)

        # ── Étape 1 : identifier l'outil ─────────────────────────────
        messages_step1 = [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"Question: {user_message}\n\nRéponds UNIQUEMENT avec un JSON."}
        ]

        llm_response = call_groq_api(messages_step1, max_tokens=256)

        # Parser le JSON
        try:
            json_start = llm_response.find('{')
            json_end = llm_response.rfind('}') + 1
            if json_start != -1 and json_end > json_start:
                tool_call = json.loads(llm_response[json_start:json_end])
            else:
                tool_call = json.loads(llm_response)
        except json.JSONDecodeError:
            return Response({"response": "Je n'ai pas compris votre question. Pouvez-vous la reformuler ?"})

        tool_name = tool_call.get('tool')

        # Réponse directe sans outil
        if not tool_name:
            direct = tool_call.get('direct_answer',
                "Je suis l'assistant data 3FPT. Je peux vous renseigner sur la formation "
                "professionnelle, le marché du travail, les taux NEET, et les offres/demandes "
                "de formation au Sénégal. Que souhaitez-vous savoir ?")
            return Response({"response": direct})

        # Vérifier que l'outil existe
        valid_tools = ['get_kpis', 'get_demandes', 'get_offres', 'get_marche',
                       'get_potentialites', 'get_recrutement', 'get_matching']
        if tool_name not in valid_tools:
            return Response({"response": "Je n'ai pas pu identifier les données à consulter. Pouvez-vous reformuler ?"})

        # Corriger les accents dans les paramètres
        params = fix_params(tool_call.get('params', {}))

        # ── Étape 2 : appeler l'endpoint interne ─────────────────────
        data = call_internal_endpoint(tool_name, params)

        # Vérifier si les données sont vides
        if is_data_empty(data):
            region = params.get('region', params.get('commune', params.get('departement', '')))
            domaine = params.get('domaine', '')
            lieu_info = f" pour {region}" if region else ""
            domaine_info = f" en {domaine}" if domaine else ""
            return Response({
                "response": f"Aucune information disponible{lieu_info}{domaine_info}. "
                           f"Essayez avec une autre région ou un autre critère."
            })

        # ── Étape 3 : formuler la réponse ────────────────────────────
        truncated_json = truncate_data(data)

        messages_step3 = [
            {"role": "system", "content": RESPONSE_PROMPT},
            {"role": "user", "content": f"Question: {user_message}\n\nDonnées:\n{truncated_json}\n\nFormule une réponse claire et concise en français."}
        ]

        final_response = call_groq_api(messages_step3, max_tokens=512)

        # Sécurité : si le LLM retourne du JSON, reformuler
        if final_response.strip().startswith('{'):
            messages_retry = [
                {"role": "system", "content": "Tu es un assistant. Réponds en TEXTE FRANÇAIS uniquement. JAMAIS de JSON."},
                {"role": "user", "content": f"Reformule en français naturel :\n{truncated_json}"}
            ]
            final_response = call_groq_api(messages_retry, max_tokens=512)

        return Response({"response": final_response})

    except Exception as e:
        error_msg = str(e)
        if "Limite" in error_msg:
            return Response(
                {"response": "Trop de requêtes. Réessayez dans quelques secondes."},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )
        return Response(
            {"response": "Une erreur est survenue. Veuillez reformuler votre question ou réessayer."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# ═══════════════════════════════════════════════════════════════════════
# COMPARAISON MULTI-RÉGIONS
# ═══════════════════════════════════════════════════════════════════════

def handle_comparison(user_message, regions):
    """Gère les comparaisons entre régions"""
    try:
        msg_lower = user_message.lower()

        # Déterminer l'outil
        if any(w in msg_lower for w in ['neet', 'emploi', 'chômage', 'chomage', 'marche', 'marché']):
            tool_name = 'get_marche'
        elif any(w in msg_lower for w in ['demande']):
            tool_name = 'get_demandes'
        elif any(w in msg_lower for w in ['offre', 'établissement', 'etablissement']):
            tool_name = 'get_offres'
        elif any(w in msg_lower for w in ['recrut', 'salaire', 'poste']):
            tool_name = 'get_recrutement'
        elif any(w in msg_lower for w in ['matching', 'adequation', 'adéquation', 'deficit', 'déficit']):
            tool_name = 'get_matching'
        else:
            tool_name = 'get_marche'

        # CAS 1 : Comparer TOUTES les régions → utiliser par_region
        if regions == 'ALL':
            data = call_internal_endpoint(tool_name, {})
            if isinstance(data, dict) and not is_data_empty(data):
                # Extraire uniquement par_region et les indicateurs résumés
                summary = {}
                for key in ['par_region', 'taux_neet_moyen', 'taux_emploi_moyen',
                            'total', 'distribution', 'score_adequation']:
                    if key in data:
                        value = data[key]
                        if isinstance(value, list) and len(value) > 14:
                            summary[key] = value[:14]
                        else:
                            summary[key] = value
                comparison_json = json.dumps(summary, ensure_ascii=False)
            else:
                return Response({"response": "Aucune donnée disponible pour la comparaison régionale."})

        # CAS 2 : Comparer 2-4 régions spécifiques
        else:
            summaries = {}
            for region in regions:
                data = call_internal_endpoint(tool_name, {'region': region})
                if isinstance(data, dict) and not is_data_empty(data):
                    summary = slim_data(data, max_items=MAX_LIST_ITEMS_COMPARISON)
                    summaries[region] = summary
                else:
                    summaries[region] = {"info": "Aucune information disponible"}
            comparison_json = json.dumps(summaries, ensure_ascii=False)

        # Tronquer si trop gros
        if len(comparison_json) > MAX_DATA_CHARS:
            comparison_json = comparison_json[:MAX_DATA_CHARS] + '...'

        messages = [
            {"role": "system", "content": RESPONSE_PROMPT},
            {"role": "user", "content": f"Question: {user_message}\n\nDonnées:\n{comparison_json}\n\nCompare les résultats de manière claire et concise. Classe les régions du meilleur au pire si possible."}
        ]

        response = call_groq_api(messages, max_tokens=512)
        return Response({"response": response})

    except Exception:
        return Response({
            "response": "Une erreur est survenue lors de la comparaison. Veuillez réessayer."
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    