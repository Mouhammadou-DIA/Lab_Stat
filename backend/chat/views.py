import os
import json
import requests
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

# ── Limite de taille du JSON envoyé au LLM ──────────────────────────
MAX_DATA_CHARS = 3000

# ── System prompt pour l'étape 1 : identification de l'outil ────────
SYSTEM_PROMPT = """Tu es l'assistant data de la plateforme 3FPT (Fonds de Financement de la Formation Professionnelle et Technique) du Sénégal.
Tu aides les utilisateurs à consulter les données sur la formation professionnelle et le marché du travail au Sénégal.

OUTILS DISPONIBLES :

1. **get_kpis** - Indicateurs clés nationaux (aucun paramètre)
   Retourne: total_demandes, total_offres, total_etablissements, taux_neet_moyen, taux_emploi_moyen, communes_avec_offre, communes_critiques, communes_elevees
   Utilise pour: questions générales sur les indicateurs nationaux, statistiques globales, vue d'ensemble

2. **get_demandes** - Statistiques sur les demandes de formation
   Paramètres optionnels: region, departement, commune, annee_source, sexe, domaine
   Utilise pour: questions sur les demandes de formation, répartition par genre, par domaine, par région

3. **get_offres** - Statistiques sur les offres de formation
   Paramètres optionnels: region, departement, commune, domaine
   Utilise pour: questions sur les offres de formation, établissements, coûts

4. **get_marche** - Données du marché du travail (taux NEET et emploi)
   Paramètres optionnels: region, departement, commune
   Utilise pour: questions sur le taux NEET, taux d'emploi, chômage des jeunes, communes critiques

5. **get_potentialites** - Potentialités économiques par commune
   Paramètres optionnels: region
   Utilise pour: questions sur les secteurs économiques, potentiel économique d'une région

6. **get_recrutement** - Besoins en recrutement des entreprises
   Paramètres optionnels: region, departement, secteur
   Utilise pour: questions sur les offres d'emploi, besoins RH, salaires, secteurs qui recrutent

7. **get_matching** - Adéquation offres/demandes par filière
   Paramètres optionnels: region
   Utilise pour: questions sur les filières en déficit, en tension, adéquation formation-emploi, gaps

LES 14 RÉGIONS DU SÉNÉGAL :
Dakar, Diourbel, Fatick, Kaffrine, Kaolack, Kédougou, Kolda, Louga, Matam, Saint-Louis, Sédhiou, Tambacounda, Thiès, Ziguinchor

RÈGLES POUR LES PARAMÈTRES :
- Si l'utilisateur mentionne une des 14 régions ci-dessus → utilise "region" (PAS "commune" ni "departement")
- Exemple : "taux NEET à Dakar" → {"tool": "get_marche", "params": {"region": "Dakar"}}
- Exemple : "offres à Thiès" → {"tool": "get_offres", "params": {"region": "Thiès"}}
- Utilise "commune" UNIQUEMENT pour les communes spécifiques (Pikine, Guédiawaye, Rufisque, etc.)
- Utilise "departement" UNIQUEMENT pour les départements spécifiques
- Si aucun lieu n'est mentionné, ne mets pas de paramètre géographique

EXEMPLES DE QUESTIONS ET RÉPONSES :
- "Indicateurs nationaux" → {"tool": "get_kpis", "params": {}}
- "Taux NEET à Dakar" → {"tool": "get_marche", "params": {"region": "Dakar"}}
- "Filières en déficit" → {"tool": "get_matching", "params": {}}
- "Combien de demandes à Thiès" → {"tool": "get_demandes", "params": {"region": "Thiès"}}
- "Secteurs qui recrutent à Kaolack" → {"tool": "get_recrutement", "params": {"region": "Kaolack"}}
- "Potentialités économiques de Ziguinchor" → {"tool": "get_potentialites", "params": {"region": "Ziguinchor"}}
- "Offres de formation en informatique" → {"tool": "get_offres", "params": {"domaine": "informatique"}}
- "Demandes par genre" → {"tool": "get_demandes", "params": {}}

CONSIGNE : Retourne UNIQUEMENT un JSON valide, sans texte avant ni après.
Format : {"tool": "nom_outil", "params": {"param1": "valeur1"}}
Si la question n'a rien à voir avec les données 3FPT : {"tool": null, "direct_answer": "Je suis l'assistant data 3FPT. Je peux répondre aux questions sur la formation professionnelle, le marché du travail, les taux NEET, les offres et demandes de formation au Sénégal."}
"""

# ── System prompt pour l'étape 3 : formulation de la réponse ────────
RESPONSE_PROMPT = """Tu es l'assistant data de la plateforme 3FPT Sénégal (Fonds de Financement de la Formation Professionnelle et Technique).
On t'a posé une question et tu as récupéré des données réelles via l'API.
Ton rôle est de formuler une RÉPONSE EN FRANÇAIS claire, naturelle et informative.

RÈGLES ABSOLUES :
- Réponds en TEXTE FRANÇAIS NATUREL. NE retourne JAMAIS de JSON.
- Les taux NEET et emploi sont en décimal dans les données (0.486 = 48.6%). Multiplie TOUJOURS × 100 pour l'affichage.
- Classification NEET : Faible (<20%), Modéré (20-40%), Élevé (40-60%), Critique (≥60%)
- Cite les chiffres précis des données fournies
- Formate les pourcentages avec 1 décimale (ex: 48.6%)
- Si les données contiennent "adequate", "tension", "gap" → ce sont les catégories du matching formation-emploi :
  * "adequate" = filières où l'offre couvre la demande
  * "tension" = filières où la demande dépasse légèrement l'offre
  * "gap" ou "deficit" = filières où la demande dépasse largement l'offre (grave sous-couverture)
- Si les données contiennent "score_adequation" → c'est le % de filières avec au moins une offre (0-100)
- Sois concis mais complet. Utilise des tirets pour lister les éléments.
- Si les données sont vides ou contiennent une erreur, dis-le clairement.
- N'invente JAMAIS de chiffres. Utilise UNIQUEMENT les données fournies.
"""


def truncate_data(data, max_chars=MAX_DATA_CHARS):
    """Tronque les données JSON pour ne pas dépasser la limite de tokens du LLM"""
    json_str = json.dumps(data, ensure_ascii=False)
    if len(json_str) <= max_chars:
        return json_str

    if isinstance(data, dict):
        truncated = {}
        for key, value in data.items():
            if isinstance(value, list) and len(value) > 10:
                truncated[key] = value[:10]
                truncated[f"_{key}_note"] = f"(limité à 10 sur {len(value)} éléments)"
            else:
                truncated[key] = value

        result = json.dumps(truncated, ensure_ascii=False)
        if len(result) <= max_chars:
            return result

    return json_str[:max_chars] + '... [données tronquées]'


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

    # Forcer l'authentification DRF
    User = get_user_model()
    user = User.objects.first()
    force_authenticate(request, user=user)

    view = view_class.as_view()
    response = view(request)

    return response.data


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def chat_view(request):
    """
    Endpoint principal du chatbot

    Body: {"message": "Quel est le taux NEET à Dakar ?"}
    Response: {"response": "Le taux NEET moyen à Dakar est de 45.2%"}
    """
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
            return Response({"response": llm_response})

        tool_name = tool_call.get('tool')

        # Réponse directe sans outil
        if not tool_name:
            direct = tool_call.get('direct_answer', llm_response)
            return Response({"response": direct})

        # Vérifier que l'outil existe
        valid_tools = ['get_kpis', 'get_demandes', 'get_offres', 'get_marche',
                       'get_potentialites', 'get_recrutement', 'get_matching']
        if tool_name not in valid_tools:
            return Response({"response": "Je n'ai pas pu identifier les données à consulter. Pouvez-vous reformuler votre question ?"})

        params = tool_call.get('params', {})

        # ── Étape 2 : appeler l'endpoint interne ─────────────────────
        data = call_internal_endpoint(tool_name, params)

        # Vérifier si l'endpoint a retourné une erreur
        if isinstance(data, dict) and 'detail' in data:
            return Response({"response": f"Erreur lors de la récupération des données: {data['detail']}"})

        # ── Étape 3 : formuler la réponse (avec données tronquées) ───
        truncated_json = truncate_data(data)

        messages_step3 = [
            {"role": "system", "content": RESPONSE_PROMPT},
            {"role": "user", "content": f"Question: {user_message}\n\nDonnées récupérées via {tool_name}:\n{truncated_json}\n\nFormule une réponse claire et concise en français à partir de ces données."}
        ]

        final_response = call_groq_api(messages_step3, max_tokens=512)

        return Response({"response": final_response})

    except Exception as e:
        error_msg = str(e)
        if "Limite" in error_msg:
            return Response(
                {"response": "Trop de requêtes. Réessayez dans quelques secondes."},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )
        return Response(
            {"error": f"Erreur: {error_msg}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )