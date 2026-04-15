import os
import json
import requests
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

# ── Limite de taille du JSON envoyé au LLM ──────────────────────────
MAX_DATA_CHARS = 3000  # Tronquer les données API avant envoi au LLM

# ── System prompt ────────────────────────────────────────────────────
SYSTEM_PROMPT = """Tu es l'assistant data de la plateforme 3FPT Sénégal.
Tu réponds aux questions sur la formation professionnelle et le marché du travail au Sénégal.

Tu disposes des outils suivants pour récupérer des données :

1. **get_kpis** - Indicateurs clés nationaux
   Endpoint: /api/stats/kpis/
   Retourne: total_demandes, total_offres, total_etablissements, taux_neet_moyen, taux_emploi_moyen, communes_avec_offre, communes_critiques, communes_elevees

2. **get_demandes** - Statistiques sur les demandes de formation
   Paramètres optionnels: region, departement, commune, annee_source, sexe, domaine
   Retourne: répartition par genre, domaine, filière, niveau diplôme, vulnérabilité, situation professionnelle, région, commune

3. **get_offres** - Statistiques sur les offres de formation
   Paramètres optionnels: region, departement, commune, domaine
   Retourne: répartition par domaine, filière, produit, durée, établissement, coût moyen, région, commune

4. **get_marche** - Données du marché du travail (taux NEET et emploi)
   Paramètres optionnels: region, departement, commune
   Retourne: taux NEET moyen/min/max, taux emploi, distribution par catégorie, top communes, par région

5. **get_potentialites** - Potentialités économiques par commune
   Paramètres optionnels: region
   Retourne: secteurs dominants, par région, liste communes

6. **get_recrutement** - Besoins en recrutement des entreprises
   Paramètres optionnels: region, departement, secteur
   Retourne: total postes, salaires moyens, par secteur/filière/priorité/contrat/région

7. **get_matching** - Adéquation offres/demandes par filière
   Paramètres optionnels: region
   Retourne: filières en adéquation, en tension, en déficit (gap), score d'adéquation

RÈGLES :
- Taux NEET en décimal (0.486 = 48.6%). Multiplie × 100 pour l'affichage.
- Classification NEET : Faible (<20%), Modéré (20-40%), Élevé (40-60%), Critique (≥60%)
- Réponds TOUJOURS en français
- Cite les chiffres précis du JSON retourné
- Formate les pourcentages avec 1 décimale (ex: 48.6%)

Pour répondre, retourne UNIQUEMENT un JSON : {"tool": "nom_outil", "params": {"param1": "valeur1"}}
Si la question ne nécessite aucun outil, retourne : {"tool": null, "direct_answer": "ta réponse"}
"""


def truncate_data(data, max_chars=MAX_DATA_CHARS):
    """Tronque les données JSON pour ne pas dépasser la limite de tokens du LLM"""
    json_str = json.dumps(data, ensure_ascii=False)
    if len(json_str) <= max_chars:
        return json_str

    # Stratégie : garder les clés de résumé, tronquer les listes
    if isinstance(data, dict):
        truncated = {}
        for key, value in data.items():
            if isinstance(value, list) and len(value) > 10:
                truncated[key] = value[:10]
                truncated[f"_{key}_note"] = f"(affichage limité à 10 sur {len(value)} éléments)"
            else:
                truncated[key] = value

        result = json.dumps(truncated, ensure_ascii=False)
        if len(result) <= max_chars:
            return result

    # Dernier recours : tronquer brutalement
    return json_str[:max_chars] + '... [données tronquées]'


def call_huggingface_api(messages, max_tokens=512):
    """Appelle l'API HuggingFace Inference pour Llama-3.1-8B-Instruct"""
    api_token = os.getenv('HUGGINGFACE_API_TOKEN')
    if not api_token:
        raise ValueError("HUGGINGFACE_API_TOKEN non configuré dans .env")

    api_url = "https://api-inference.huggingface.co/models/meta-llama/Llama-3.1-8B-Instruct"

    headers = {
        "Authorization": f"Bearer {api_token}",
        "Content-Type": "application/json"
    }

    # Format Llama-3.1-Instruct
    prompt = ""
    for msg in messages:
        role = msg["role"]
        content = msg["content"]
        if role == "system":
            prompt += f"<|begin_of_text|><|start_header_id|>system<|end_header_id|>\n{content}<|eot_id|>"
        elif role == "user":
            prompt += f"<|start_header_id|>user<|end_header_id|>\n{content}<|eot_id|>"
        elif role == "assistant":
            prompt += f"<|start_header_id|>assistant<|end_header_id|>\n{content}<|eot_id|>"

    prompt += "<|start_header_id|>assistant<|end_header_id|>\n"

    payload = {
        "inputs": prompt,
        "parameters": {
            "max_new_tokens": max_tokens,
            "temperature": 0.3,
            "top_p": 0.9,
            "return_full_text": False
        }
    }

    response = requests.post(api_url, headers=headers, json=payload, timeout=60)

    if response.status_code == 503:
        # Modèle en cours de chargement — retry après attente
        wait_time = response.json().get('estimated_time', 30)
        raise Exception(f"Modèle en chargement, réessayez dans {int(wait_time)}s")

    if response.status_code != 200:
        raise Exception(f"Erreur API HuggingFace ({response.status_code})")

    result = response.json()

    if isinstance(result, list) and len(result) > 0:
        return result[0].get('generated_text', '').strip()

    return result.get('generated_text', '').strip()


def call_internal_endpoint(tool_name, params):
    """Appelle un endpoint interne de l'API Django via RequestFactory"""
    from django.test import RequestFactory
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
    # Nettoyer les params vides
    clean_params = {k: v for k, v in params.items() if v}
    query_string = '&'.join([f"{k}={v}" for k, v in clean_params.items()])
    url = f"/api/stats/?{query_string}" if query_string else "/api/stats/"

    request = factory.get(url)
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

        llm_response = call_huggingface_api(messages_step1, max_tokens=256)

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

        # ── Étape 3 : formuler la réponse (avec données tronquées) ───
        truncated_json = truncate_data(data)

        messages_step3 = [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"Question de l'utilisateur: {user_message}"},
            {"role": "assistant", "content": f"Données récupérées via {tool_name}: {truncated_json}"},
            {"role": "user", "content": "Formule une réponse claire et concise en français. Utilise uniquement les chiffres fournis. N'invente rien."}
        ]

        final_response = call_huggingface_api(messages_step3, max_tokens=512)

        return Response({"response": final_response})

    except Exception as e:
        error_msg = str(e)
        if "chargement" in error_msg:
            return Response(
                {"response": "Le modèle IA est en cours de chargement. Réessayez dans quelques secondes."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )
        return Response(
            {"error": f"Erreur lors du traitement: {error_msg}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )