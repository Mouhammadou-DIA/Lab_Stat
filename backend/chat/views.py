import os
import json
import requests
import unicodedata
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

# ── Clés volumineuses à exclure pour le résumé ──────────────────────
HEAVY_KEYS = [
    'toutes_communes', 'par_commune', 'par_region', 'par_departement',
    'par_domaine', 'par_filiere', 'par_secteur', 'par_etablissement',
    'par_produit', 'par_duree', 'par_contrat', 'par_priorite',
    'par_niveau', 'par_vulnerabilite', 'par_situation',
    'communes', 'details_communes',
]

# ── Limite de taille du JSON envoyé au LLM ──────────────────────────
MAX_DATA_CHARS = 4000

# ── System prompt pour l'étape 1 : identification de l'outil ────────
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
- Exemple : "taux NEET à Dakar" → {"tool": "get_marche", "params": {"region": "Dakar"}}
- Exemple : "offres à Thiès" → {"tool": "get_offres", "params": {"region": "Thiès"}}
- Exemple : "combien d'offres à Thiès" → {"tool": "get_offres", "params": {"region": "Thiès"}}
- N'utilise "commune" QUE pour des noms qui ne sont PAS dans la liste des 14 régions
- "Score d'adéquation" ou "adéquation" → {"tool": "get_matching", "params": {}}
- "Et pour X ?" sans contexte → {"tool": "get_kpis", "params": {}}

CONSIGNE : Retourne UNIQUEMENT un JSON valide. Rien d'autre.
{"tool": "nom_outil", "params": {"param1": "valeur1"}}
Si hors sujet 3FPT : {"tool": null, "direct_answer": "Je suis l'assistant data 3FPT. Je peux vous renseigner sur la formation professionnelle, le marché du travail, les taux NEET, et les offres/demandes de formation au Sénégal. Que souhaitez-vous savoir ?"}
"""

# ── System prompt pour l'étape 3 : formulation de la réponse ────────
RESPONSE_PROMPT = """Tu es l'assistant data de la plateforme 3FPT du Sénégal.
L'utilisateur a posé une question et tu as récupéré des données réelles.
Formule une RÉPONSE EN FRANÇAIS claire et naturelle.

RÈGLES ABSOLUES :
1. Réponds en TEXTE FRANÇAIS NATUREL. JAMAIS de JSON.
2. Les taux sont en décimal (0.486 = 48.6%). Multiplie TOUJOURS × 100.
3. Classification NEET : Faible (<20%), Modéré (20-40%), Élevé (40-60%), Critique (≥60%)
4. Formate les pourcentages avec 1 décimale (ex: 48.6%)
5. N'invente JAMAIS de chiffres.
6. NE MENTIONNE JAMAIS : JSON, API, endpoint, champs, base de données, paramètres, données récupérées, données fournies.
7. Si une donnée vaut 0 ou est absente → "Aucune donnée disponible pour [lieu/domaine]".
8. Parle comme un analyste qui présente des résultats à un décideur.
9. Pour le matching :
    - "adequate" = filières où l'offre couvre la demande
    - "tension" = filières où la demande dépasse légèrement l'offre
    - "gap" = filières en déficit (demande >> offre)
    - "score_adequation" = pourcentage de filières couvertes
10. Sois concis. Maximum 15 lignes sauf si l'utilisateur demande le détail.
"""


def slim_data(data):
    """Allège les données en supprimant les listes volumineuses de communes/détails.
    Garde les indicateurs résumés et les listes courtes (≤15 éléments)."""
    if not isinstance(data, dict):
        return data

    slimmed = {}
    for key, value in data.items():
        # Exclure les clés volumineuses connues
        if key in HEAVY_KEYS:
            if isinstance(value, list) and len(value) > 15:
                slimmed[key] = value[:15]
                slimmed[f"_{key}_total"] = len(value)
            elif isinstance(value, list):
                slimmed[key] = value
            # Sinon on skip complètement
            continue

        # Pour les autres listes longues, tronquer à 15
        if isinstance(value, list) and len(value) > 15:
            slimmed[key] = value[:15]
            slimmed[f"_{key}_total"] = len(value)
        else:
            slimmed[key] = value

    return slimmed


def truncate_data(data, max_chars=MAX_DATA_CHARS):
    """Allège puis tronque les données JSON"""
    # Étape 1 : alléger les clés volumineuses
    slimmed = slim_data(data)
    json_str = json.dumps(slimmed, ensure_ascii=False)

    if len(json_str) <= max_chars:
        return json_str

    # Étape 2 : tronquer les listes restantes à 10
    if isinstance(slimmed, dict):
        truncated = {}
        for key, value in slimmed.items():
            if isinstance(value, list) and len(value) > 10:
                truncated[key] = value[:10]
                truncated[f"_{key}_total"] = len(value)
            else:
                truncated[key] = value

        result = json.dumps(truncated, ensure_ascii=False)
        if len(result) <= max_chars:
            return result

    # Étape 3 : tronquer les listes à 5
    if isinstance(slimmed, dict):
        minimal = {}
        for key, value in slimmed.items():
            if key.startswith('_'):
                minimal[key] = value
            elif isinstance(value, list) and len(value) > 5:
                minimal[key] = value[:5]
                minimal[f"_{key}_total"] = len(value)
            else:
                minimal[key] = value

        result = json.dumps(minimal, ensure_ascii=False)
        if len(result) <= max_chars:
            return result

    # Dernier recours
    return json_str[:max_chars] + '...'


def call_groq_api(messages, max_tokens=512):
    """Appelle l'API Groq (compatible OpenAI) avec Llama-3.1-8B"""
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
    """Appelle un endpoint interne de l'API Django via RequestFactory"""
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
        numeric_values = [v for v in data.values() if isinstance(v, (int, float))]
        if numeric_values and all(v == 0 for v in numeric_values):
            list_values = [v for v in data.values() if isinstance(v, list)]
            if all(len(v) == 0 for v in list_values):
                return True
    return False


def normalize_text(text):
    """Supprime les accents pour la comparaison"""
    nfkd = unicodedata.normalize('NFKD', text)
    return ''.join(c for c in nfkd if not unicodedata.combining(c)).lower()


def detect_comparison(user_message):
    """Détecte si la question demande une comparaison entre régions"""
    regions = ['Dakar', 'Diourbel', 'Fatick', 'Kaffrine', 'Kaolack',
               'Kédougou', 'Kolda', 'Louga', 'Matam', 'Saint-Louis',
               'Sédhiou', 'Tambacounda', 'Thiès', 'Ziguinchor']

    compare_words = ['compare', 'comparer', 'versus', 'vs', 'contre',
                     'difference', 'différence', 'rapport']
    msg_normalized = normalize_text(user_message)

    is_comparison = any(w in msg_normalized for w in compare_words)
    found_regions = [r for r in regions if normalize_text(r) in msg_normalized]

    if is_comparison and len(found_regions) >= 2:
        return found_regions
    return None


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
        # ── Vérifier si c'est une comparaison ────────────────────────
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
                "Je suis l'assistant data 3FPT. Je peux vous renseigner sur la formation professionnelle, "
                "le marché du travail, les taux NEET, et les offres/demandes de formation au Sénégal. "
                "Que souhaitez-vous savoir ?")
            return Response({"response": direct})

        # Vérifier que l'outil existe
        valid_tools = ['get_kpis', 'get_demandes', 'get_offres', 'get_marche',
                       'get_potentialites', 'get_recrutement', 'get_matching']
        if tool_name not in valid_tools:
            return Response({"response": "Je n'ai pas pu identifier les données à consulter. Pouvez-vous reformuler votre question ?"})

        params = tool_call.get('params', {})

        # ── Étape 2 : appeler l'endpoint interne ─────────────────────
        data = call_internal_endpoint(tool_name, params)

        # Vérifier si les données sont vides
        if is_data_empty(data):
            region = params.get('region', params.get('commune', params.get('departement', '')))
            domaine = params.get('domaine', '')
            lieu_info = f" pour {region}" if region else ""
            domaine_info = f" en {domaine}" if domaine else ""
            return Response({
                "response": f"Aucune donnée disponible{lieu_info}{domaine_info}. "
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
                {"role": "system", "content": "Tu es un assistant. Réponds en TEXTE FRANÇAIS. JAMAIS de JSON."},
                {"role": "user", "content": f"Reformule ces données en français naturel :\n{truncated_json}"}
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


def handle_comparison(user_message, regions):
    """Gère les comparaisons entre plusieurs régions"""
    try:
        # Déterminer l'outil à utiliser
        msg_lower = user_message.lower()
        if any(w in msg_lower for w in ['neet', 'emploi', 'chômage', 'chomage', 'marche', 'marché']):
            tool_name = 'get_marche'
        elif any(w in msg_lower for w in ['demande']):
            tool_name = 'get_demandes'
        elif any(w in msg_lower for w in ['offre', 'établissement']):
            tool_name = 'get_offres'
        elif any(w in msg_lower for w in ['recrut', 'salaire', 'poste']):
            tool_name = 'get_recrutement'
        else:
            tool_name = 'get_marche'

        # Appeler l'API pour chaque région — résumé léger uniquement
        summaries = {}
        for region in regions:
            data = call_internal_endpoint(tool_name, {'region': region})
            if isinstance(data, dict) and not is_data_empty(data):
                summary = {k: v for k, v in data.items() if k not in HEAVY_KEYS}
                summaries[region] = summary
            else:
                summaries[region] = {"info": "Aucune donnée disponible"}

        comparison_json = json.dumps(summaries, ensure_ascii=False)

        # Si encore trop gros, tronquer
        if len(comparison_json) > MAX_DATA_CHARS:
            comparison_json = comparison_json[:MAX_DATA_CHARS] + '...'

        messages = [
            {"role": "system", "content": RESPONSE_PROMPT},
            {"role": "user", "content": f"Question: {user_message}\n\nDonnées comparatives:\n{comparison_json}\n\nCompare les résultats entre les régions de manière claire et concise."}
        ]

        response = call_groq_api(messages, max_tokens=512)
        return Response({"response": response})

    except Exception:
        return Response({
            "response": "Une erreur est survenue lors de la comparaison. Veuillez réessayer."
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)