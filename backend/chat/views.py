import os
import json
import requests
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.conf import settings

# System prompt avec description des endpoints
SYSTEM_PROMPT = """Tu es l'assistant data de la plateforme 3FPT Sénégal.
Tu réponds aux questions sur la formation professionnelle et le marché du travail au Sénégal.

Tu disposes des outils suivants pour récupérer des données :

1. **get_kpis** - Indicateurs clés nationaux
   Endpoint: /api/stats/kpis/
   Retourne: total_demandes, total_offres, total_etablissements, taux_neet_moyen, taux_emploi_moyen, communes_avec_offre, communes_critiques, communes_elevees

2. **get_demandes** - Statistiques sur les demandes de formation
   Endpoint: /api/stats/demandes/
   Paramètres optionnels: region, departement, commune, annee_source, sexe, domaine
   Retourne: répartition par genre, domaine, filière, niveau diplôme, vulnérabilité, situation professionnelle, région, commune

3. **get_offres** - Statistiques sur les offres de formation
   Endpoint: /api/stats/offres/
   Paramètres optionnels: region, departement, commune, domaine
   Retourne: répartition par domaine, filière, produit, durée, établissement, coût moyen, région, commune

4. **get_marche** - Données du marché du travail (taux NEET et emploi)
   Endpoint: /api/stats/marche/
   Paramètres optionnels: region, departement, commune
   Retourne: taux NEET moyen/min/max, taux emploi, distribution par catégorie, top communes, par région

5. **get_potentialites** - Potentialités économiques par commune
   Endpoint: /api/stats/potentialites/
   Paramètres optionnels: region
   Retourne: secteurs dominants, par région, liste communes

6. **get_recrutement** - Besoins en recrutement des entreprises
   Endpoint: /api/stats/recrutement/
   Paramètres optionnels: region, departement, secteur
   Retourne: total postes, salaires moyens, par secteur/filière/priorité/contrat/région

7. **get_matching** - Adéquation offres/demandes par filière
   Endpoint: /api/stats/matching/
   Paramètres optionnels: region
   Retourne: filières en adéquation, en tension, en déficit (gap), score d'adéquation

RÈGLES IMPORTANTES :
- Les taux NEET sont stockés en décimal (0.486 = 48.6%). Multiplie par 100 pour l'affichage.
- Classification NEET : Faible (<20%), Modéré (20-40%), Élevé (40-60%), Critique (≥60%)
- Réponds TOUJOURS en français
- Si tu ne peux pas répondre avec les outils disponibles, dis-le clairement
- Cite les chiffres précis du JSON retourné
- Formate les pourcentages avec 1 décimale (ex: 48.6%)

Pour répondre à une question :
1. Identifie quel outil utiliser
2. Extrais les paramètres de filtrage de la question (région, département, etc.)
3. Retourne un JSON avec : {"tool": "nom_outil", "params": {"param1": "valeur1", ...}}
"""


def call_huggingface_api(messages):
    """Appelle l'API HuggingFace Inference pour Llama-3.1-8B-Instruct"""
    api_token = os.getenv('HUGGINGFACE_API_TOKEN')
    if not api_token:
        raise ValueError("HUGGINGFACE_API_TOKEN non configuré dans .env")
    
    api_url = "https://api-inference.huggingface.co/models/meta-llama/Llama-3.1-8B-Instruct"
    
    headers = {
        "Authorization": f"Bearer {api_token}",
        "Content-Type": "application/json"
    }
    
    # Format du prompt pour Llama-3.1-Instruct
    prompt = ""
    for msg in messages:
        if msg["role"] == "system":
            prompt += f"<|begin_of_text|><|start_header_id|>system<|end_header_id|>\n{msg['content']}<|eot_id|>"
        elif msg["role"] == "user":
            prompt += f"<|start_header_id|>user<|end_header_id|>\n{msg['content']}<|eot_id|>"
        elif msg["role"] == "assistant":
            prompt += f"<|start_header_id|>assistant<|end_header_id|>\n{msg['content']}<|eot_id|>"
    
    prompt += "<|start_header_id|>assistant<|end_header_id|>\n"
    
    payload = {
        "inputs": prompt,
        "parameters": {
            "max_new_tokens": 512,
            "temperature": 0.3,
            "top_p": 0.9,
            "return_full_text": False
        }
    }
    
    response = requests.post(api_url, headers=headers, json=payload, timeout=30)
    
    if response.status_code != 200:
        raise Exception(f"Erreur API HuggingFace: {response.status_code} - {response.text}")
    
    result = response.json()
    
    # L'API retourne une liste avec un dict contenant 'generated_text'
    if isinstance(result, list) and len(result) > 0:
        return result[0].get('generated_text', '').strip()
    
    return result.get('generated_text', '').strip()


def call_internal_endpoint(tool_name, params):
    """Appelle un endpoint interne de l'API Django"""
    tool_mapping = {
        'get_kpis': '/api/stats/kpis/',
        'get_demandes': '/api/stats/demandes/',
        'get_offres': '/api/stats/offres/',
        'get_marche': '/api/stats/marche/',
        'get_potentialites': '/api/stats/potentialites/',
        'get_recrutement': '/api/stats/recrutement/',
        'get_matching': '/api/stats/matching/',
    }
    
    endpoint = tool_mapping.get(tool_name)
    if not endpoint:
        return {"error": f"Outil inconnu: {tool_name}"}
    
    # Construction de l'URL avec paramètres
    from django.test import RequestFactory
    from stats.views import (
        KPIsView, DemandesStatsView, OffresStatsView,
        MarcheStatsView, PotentialitesStatsView,
        RecrutementStatsView, MatchingView
    )
    
    factory = RequestFactory()
    
    # Construction de la query string
    query_string = '&'.join([f"{k}={v}" for k, v in params.items()])
    url = f"{endpoint}?{query_string}" if query_string else endpoint
    
    request = factory.get(url)
    
    # Mapping des vues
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
        return {"error": f"Vue non trouvée pour: {tool_name}"}
    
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
    
    try:
        # Étape 1 : Demander au LLM d'identifier l'outil à utiliser
        messages = [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"Question: {user_message}\n\nRéponds UNIQUEMENT avec un JSON au format: {{\"tool\": \"nom_outil\", \"params\": {{...}}}}"}
        ]
        
        llm_response = call_huggingface_api(messages)
        
        # Parser la réponse JSON du LLM
        try:
            # Extraire le JSON de la réponse (peut contenir du texte avant/après)
            json_start = llm_response.find('{')
            json_end = llm_response.rfind('}') + 1
            if json_start != -1 and json_end > json_start:
                tool_call = json.loads(llm_response[json_start:json_end])
            else:
                tool_call = json.loads(llm_response)
        except json.JSONDecodeError:
            # Si le LLM ne retourne pas de JSON, c'est qu'il répond directement
            return Response({"response": llm_response})
        
        tool_name = tool_call.get('tool')
        params = tool_call.get('params', {})
        
        if not tool_name:
            return Response({"response": llm_response})
        
        # Étape 2 : Appeler l'endpoint interne
        data = call_internal_endpoint(tool_name, params)
        
        # Étape 3 : Demander au LLM de formuler une réponse naturelle
        messages = [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"Question: {user_message}"},
            {"role": "assistant", "content": f"J'ai récupéré ces données: {json.dumps(data, ensure_ascii=False)}"},
            {"role": "user", "content": "Formule une réponse claire et concise en français à partir de ces données. N'invente rien, utilise uniquement les chiffres fournis."}
        ]
        
        final_response = call_huggingface_api(messages)
        
        return Response({"response": final_response})
    
    except Exception as e:
        return Response(
            {"error": f"Erreur lors du traitement: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
