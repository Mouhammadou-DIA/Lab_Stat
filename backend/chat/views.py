import os
import json
import re
import requests
import unicodedata
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

# ── Mapping des régions ─────────────────────────────────────────────
REGIONS_MAP = {
    'dakar': 'Dakar', 'diourbel': 'Diourbel', 'fatick': 'Fatick',
    'kaffrine': 'Kaffrine', 'kaolack': 'Kaolack', 'kedougou': 'Kédougou',
    'kolda': 'Kolda', 'louga': 'Louga', 'matam': 'Matam',
    'saint-louis': 'Saint-Louis', 'sedhiou': 'Sédhiou',
    'tambacounda': 'Tambacounda', 'thies': 'Thiès', 'ziguinchor': 'Ziguinchor',
}

SUMMARY_KEYS = [
    'total', 'total_demandes', 'total_offres', 'total_etablissements',
    'total_communes', 'total_regions', 'total_departements',
    'taux_neet_moyen', 'taux_emploi_moyen', 'neet_min', 'neet_max',
    'communes_avec_offre', 'communes_avec_marche',
    'communes_critiques', 'communes_elevees',
    'distribution', 'score_adequation', 'total_postes', 'salaire_moyen',
]

LIST_KEYS_KEEP = [
    'gaps', 'tensions', 'adequate', 'top_neet', 'top_emploi', 'par_genre', 'par_sexe',
]

MAX_LIST_ITEMS = 10
MAX_LIST_ITEMS_COMPARISON = 5
MAX_DATA_CHARS = 4000

# ── System prompts ──────────────────────────────────────────────────
SYSTEM_PROMPT = """Tu es l'assistant data de la plateforme 3FPT (Fonds de Financement de la Formation Professionnelle et Technique) du Sénégal.

OUTILS DISPONIBLES :

1. **get_kpis** - Indicateurs clés nationaux (aucun paramètre)
2. **get_demandes** - Statistiques demandes de formation (params: region, departement, commune, annee_source, sexe, domaine)
3. **get_offres** - Statistiques offres de formation (params: region, departement, commune, domaine)
4. **get_marche** - Taux NEET et emploi (params: region, departement, commune)
5. **get_potentialites** - Potentialités économiques (params: region)
6. **get_recrutement** - Besoins en recrutement (params: region, departement, secteur)
7. **get_matching** - Adéquation offres/demandes par filière (params: region)

LES 14 RÉGIONS : Dakar, Diourbel, Fatick, Kaffrine, Kaolack, Kédougou, Kolda, Louga, Matam, Saint-Louis, Sédhiou, Tambacounda, Thiès, Ziguinchor

RÈGLES :
- Ces 14 noms sont des RÉGIONS → utilise "region" comme paramètre
- ÉCRIS les noms avec accents : Thiès, Kédougou, Sédhiou
- "Score d'adéquation" → {"tool": "get_matching", "params": {}}

Retourne UNIQUEMENT un JSON : {"tool": "nom_outil", "params": {"param1": "valeur1"}}
Si hors sujet : {"tool": null, "direct_answer": "Je suis l'assistant data 3FPT. Je peux vous renseigner sur la formation professionnelle, le marché du travail, les taux NEET, et les offres/demandes de formation au Sénégal. Que souhaitez-vous savoir ?"}
"""

RESPONSE_PROMPT = """Tu es l'assistant data de la plateforme 3FPT du Sénégal.
Formule une RÉPONSE EN FRANÇAIS claire et naturelle.

RÈGLES :
1. TEXTE FRANÇAIS NATUREL. JAMAIS de JSON.
2. Taux en décimal (0.486 = 48.6%). Multiplie × 100.
3. Classification NEET : Faible (<20%), Modéré (20-40%), Élevé (40-60%), Critique (≥60%)
4. Pourcentages avec 1 décimale.
5. N'invente JAMAIS de chiffres.
6. NE MENTIONNE JAMAIS : JSON, API, endpoint, champs, base de données, données récupérées.
7. Parle comme un analyste présentant des résultats.
8. Matching : "adequate" = offre couvre demande, "tension" = demande > offre légèrement, "gap" = déficit grave.
9. Maximum 15 lignes sauf demande de détail.
"""

RAG_PROMPT = """Tu es l'assistant de la plateforme 3FPT du Sénégal.
On t'a posé une question et tu disposes d'extraits du rapport d'étude pour y répondre.

RÈGLES :
1. Réponds en FRANÇAIS NATUREL, de manière claire et concise.
2. Base-toi UNIQUEMENT sur les extraits fournis.
3. Si les extraits ne contiennent pas la réponse, dis-le honnêtement.
4. Cite le numéro de page quand c'est pertinent (ex: "Selon le rapport (p.12), ...").
5. NE MENTIONNE JAMAIS : JSON, API, endpoint, chunks, embeddings, index.
6. Parle comme un analyste qui a lu le rapport.
7. Maximum 15 lignes sauf demande de détail.
"""

LANGUAGE_RULES_PROMPT = """
LANGUE :
- Réponds dans la même langue que la question de l'utilisateur.
- Si la question est en français, réponds en français.
- If the question is in English, answer in English.
"""

FALLBACK_MESSAGES = {
    "fr": {
        "missing_message": "Le champ 'message' est requis",
        "too_long": "Message trop long (500 caractères max)",
        "rapport_not_found": "Je n'ai pas trouvé d'information pertinente dans le rapport sur ce sujet. Essayez de reformuler votre question.",
        "not_understood": "Je n'ai pas compris votre question. Pouvez-vous la reformuler ?",
        "direct_default": "Je suis l'assistant data 3FPT. Je peux vous renseigner sur la formation professionnelle, le marché du travail, les taux NEET, et les offres/demandes de formation au Sénégal. Que souhaitez-vous savoir ?",
        "tool_not_identified": "Je n'ai pas pu identifier les données à consulter. Pouvez-vous reformuler ?",
        "no_data_template": "Aucune information disponible{lieu_info}{domaine_info}. Essayez avec une autre région ou un autre critère.",
        "rate_limit": "Trop de requêtes. Réessayez dans quelques secondes.",
        "generic_error": "Une erreur est survenue. Veuillez reformuler votre question ou réessayer.",
        "comparison_no_data": "Aucune donnée disponible pour la comparaison régionale.",
        "comparison_error": "Une erreur est survenue lors de la comparaison. Veuillez réessayer.",
    },
    "en": {
        "missing_message": "The 'message' field is required",
        "too_long": "Message too long (max 500 characters)",
        "rapport_not_found": "I could not find relevant information in the report on this topic. Please try rephrasing your question.",
        "not_understood": "I couldn't understand your question. Could you please rephrase it?",
        "direct_default": "I am the 3FPT data assistant. I can help you with vocational training, labour market indicators, NEET rates, and training supply/demand in Senegal. What would you like to know?",
        "tool_not_identified": "I couldn't identify which data to query. Could you rephrase your question?",
        "no_data_template": "No information available{lieu_info}{domaine_info}. Try another region or criterion.",
        "rate_limit": "Too many requests. Please try again in a few seconds.",
        "generic_error": "An error occurred. Please rephrase your question or try again.",
        "comparison_no_data": "No data available for regional comparison.",
        "comparison_error": "An error occurred during comparison. Please try again.",
    },
}


# ═══════════════════════════════════════════════════════════════════════
# UTILITAIRES
# ═══════════════════════════════════════════════════════════════════════

def normalize_text(text):
    nfkd = unicodedata.normalize('NFKD', text)
    return ''.join(c for c in nfkd if not unicodedata.combining(c)).lower()


def fix_region_name(name):
    if not name:
        return name
    normalized = normalize_text(name.strip())
    return REGIONS_MAP.get(normalized, name)


def detect_language(text):
    txt = normalize_text(text or "")
    en_markers = [
        "what", "which", "how", "where", "when", "why", "show", "give",
        "compare", "summary", "report", "employment", "training", "rate",
        "in ", " for ", " of ", " and ", "the ",
    ]
    fr_markers = [
        "quel", "quelle", "quels", "comment", "ou", "quand", "pourquoi",
        "montre", "donne", "comparer", "resume", "rapport", "emploi",
        "formation", "taux", " le ", " la ", " les ", " des ", " du ",
    ]
    en_score = sum(1 for w in en_markers if w in txt)
    fr_score = sum(1 for w in fr_markers if w in txt)
    return "en" if en_score > fr_score else "fr"


def msg(lang, key):
    return FALLBACK_MESSAGES.get(lang, FALLBACK_MESSAGES["fr"]).get(key, FALLBACK_MESSAGES["fr"][key])


def response_prompt_for(lang):
    base = RESPONSE_PROMPT
    if lang == "en":
        base = base.replace("Formule une RÉPONSE EN FRANÇAIS claire et naturelle.", "Write a clear and natural response in ENGLISH.")
        base = base.replace("1. TEXTE FRANÇAIS NATUREL. JAMAIS de JSON.", "1. NATURAL ENGLISH TEXT. NEVER return JSON.")
        base = base.replace("7. Parle comme un analyste présentant des résultats.", "7. Speak like an analyst presenting results.")
        base = base.replace("9. Maximum 15 lignes sauf demande de détail.", "9. Maximum 15 lines unless details are requested.")
    return base + LANGUAGE_RULES_PROMPT


def rag_prompt_for(lang):
    base = RAG_PROMPT
    if lang == "en":
        base = base.replace("1. Réponds en FRANÇAIS NATUREL, de manière claire et concise.", "1. Answer in NATURAL ENGLISH, clearly and concisely.")
        base = base.replace('4. Cite le numéro de page quand c\'est pertinent (ex: "Selon le rapport (p.12), ...").', '4. Cite the page number when relevant (e.g., "According to the report (p.12), ...").')
        base = base.replace("6. Parle comme un analyste qui a lu le rapport.", "6. Speak like an analyst who has read the report.")
        base = base.replace("7. Maximum 15 lignes sauf demande de détail.", "7. Maximum 15 lines unless details are requested.")
    return base + LANGUAGE_RULES_PROMPT


def fix_params(params):
    fixed = {}
    for key, value in params.items():
        if key == 'region' and value:
            fixed[key] = fix_region_name(value)
        else:
            fixed[key] = value
    return fixed


def slim_data(data, max_items=MAX_LIST_ITEMS):
    if not isinstance(data, dict):
        return data
    slimmed = {}
    for key, value in data.items():
        if key in SUMMARY_KEYS:
            slimmed[key] = value
            continue
        if key in LIST_KEYS_KEEP:
            if isinstance(value, list) and len(value) > max_items:
                slimmed[key] = value[:max_items]
                slimmed[f"_{key}_total"] = len(value)
            else:
                slimmed[key] = value
            continue
        if isinstance(value, list):
            if len(value) <= max_items:
                slimmed[key] = value
            else:
                slimmed[f"{key}_count"] = len(value)
            continue
        if isinstance(value, (str, int, float, bool)):
            slimmed[key] = value
        elif isinstance(value, dict) and len(json.dumps(value, ensure_ascii=False)) < 500:
            slimmed[key] = value
    return slimmed


def truncate_data(data, max_chars=MAX_DATA_CHARS):
    slimmed = slim_data(data)
    json_str = json.dumps(slimmed, ensure_ascii=False)
    if len(json_str) <= max_chars:
        return json_str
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
    api_key = os.getenv('GROQ_API_KEY')
    if not api_key:
        raise ValueError("GROQ_API_KEY non configuré dans .env")
    response = requests.post(
        'https://api.groq.com/openai/v1/chat/completions',
        headers={'Authorization': f'Bearer {api_key}', 'Content-Type': 'application/json'},
        json={'model': 'llama-3.1-8b-instant', 'messages': messages, 'max_tokens': max_tokens, 'temperature': 0.3},
        timeout=30
    )
    if response.status_code == 429:
        raise Exception("Limite de requêtes atteinte. Réessayez dans quelques secondes.")
    if response.status_code != 200:
        raise Exception(f"Erreur API Groq ({response.status_code})")
    result = response.json()
    return result['choices'][0]['message']['content'].strip()


def call_internal_endpoint(tool_name, params):
    from django.test import RequestFactory
    from django.contrib.auth import get_user_model
    from rest_framework.test import force_authenticate
    from stats.views import (
        KPIsView, DemandesStatsView, OffresStatsView,
        MarcheStatsView, PotentialitesStatsView,
        RecrutementStatsView, MatchingView
    )
    view_mapping = {
        'get_kpis': KPIsView, 'get_demandes': DemandesStatsView,
        'get_offres': OffresStatsView, 'get_marche': MarcheStatsView,
        'get_potentialites': PotentialitesStatsView,
        'get_recrutement': RecrutementStatsView, 'get_matching': MatchingView,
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
    if not data:
        return True
    if isinstance(data, dict):
        if 'detail' in data or 'error' in data:
            return True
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
    compare_words = ['compare', 'comparer', 'comparaison', 'versus', 'vs',
                     'contre', 'difference', 'différence']
    msg_normalized = normalize_text(user_message)
    is_comparison = any(w in msg_normalized for w in compare_words)
    if not is_comparison:
        return None

    all_words = ['les regions', 'toutes les regions', 'chaque region',
                 'par region', 'entre regions', 'toutes regions']
    if any(w in msg_normalized for w in all_words):
        return 'ALL'

    found_regions = []
    for norm_name, real_name in REGIONS_MAP.items():
        pattern = r'\b' + re.escape(norm_name) + r'\b'
        if re.search(pattern, msg_normalized):
            found_regions.append(real_name)

    if len(found_regions) >= 2 and len(found_regions) <= 4:
        return found_regions
    return None


# ═══════════════════════════════════════════════════════════════════════
# RAG — Recherche dans le rapport
# ═══════════════════════════════════════════════════════════════════════

def handle_rapport_question(user_message, lang="fr"):
    """Répond à une question en utilisant le rapport indexé (RAG)"""
    try:
        from chat.rag import search_rapport, format_context
    except ImportError:
        return None

    results = search_rapport(user_message)
    if not results:
        return None

    context = format_context(results)

    messages = [
        {"role": "system", "content": rag_prompt_for(lang)},
        {"role": "user", "content": f"Question: {user_message}\n\nExtraits du rapport:\n{context}\n\nRespond in the same language as the user question."}
    ]

    response = call_groq_api(messages, max_tokens=512)
    return response


def handle_hybrid_question(user_message, api_data, tool_name, lang="fr"):
    """Répond en combinant données API et extraits du rapport"""
    try:
        from chat.rag import search_rapport, format_context
    except ImportError:
        return None

    results = search_rapport(user_message, top_k=2)
    if not results:
        return None

    context = format_context(results)
    truncated_json = truncate_data(api_data)

    messages = [
        {"role": "system", "content": response_prompt_for(lang) + "\n\nYou also have report excerpts to enrich the answer. Cite the page when relevant."},
        {"role": "user", "content": f"Question: {user_message}\n\nDonnées chiffrées via {tool_name}:\n{truncated_json}\n\nExtraits du rapport:\n{context}\n\nFormule une réponse complète en combinant les chiffres et le contexte du rapport."}
    ]

    response = call_groq_api(messages, max_tokens=512)
    return response


# ═══════════════════════════════════════════════════════════════════════
# VUE PRINCIPALE
# ═══════════════════════════════════════════════════════════════════════

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def chat_view(request):
    """Endpoint principal du chatbot"""
    user_message = request.data.get('message', '').strip()
    lang = detect_language(user_message)

    if not user_message:
        return Response({"error": msg(lang, "missing_message")}, status=status.HTTP_400_BAD_REQUEST)
    if len(user_message) > 500:
        return Response({"error": msg(lang, "too_long")}, status=status.HTTP_400_BAD_REQUEST)

    try:
        # ── Comparaison ? ────────────────────────────────────────────
        comparison_regions = detect_comparison(user_message)
        if comparison_regions:
            return handle_comparison(user_message, comparison_regions, lang)

        # ── Classifier la question : rapport / data / both ──────────
        question_type = 'data'
        try:
            from chat.rag import is_rapport_question, load_index
            index = load_index()
            if index:
                question_type = is_rapport_question(user_message)
        except ImportError:
            pass

        # ── Question purement RAPPORT → RAG seul ────────────────────
        if question_type == 'rapport':
            rapport_response = handle_rapport_question(user_message, lang)
            if rapport_response:
                return Response({"response": rapport_response})
            # Fallback si RAG ne trouve rien
            return Response({"response": msg(lang, "rapport_not_found")})

        # ── Étape 1 : identifier l'outil (questions data ou both) ────
        messages_step1 = [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"Question: {user_message}\n\nReturn ONLY JSON. Preserve proper Senegal region names (with accents)."}
        ]

        llm_response = call_groq_api(messages_step1, max_tokens=256)

        try:
            json_start = llm_response.find('{')
            json_end = llm_response.rfind('}') + 1
            if json_start != -1 and json_end > json_start:
                tool_call = json.loads(llm_response[json_start:json_end])
            else:
                tool_call = json.loads(llm_response)
        except json.JSONDecodeError:
            return Response({"response": msg(lang, "not_understood")})

        tool_name = tool_call.get('tool')

        if not tool_name:
            # Pas d'outil identifié → essayer le RAG
            rapport_response = handle_rapport_question(user_message, lang)
            if rapport_response:
                return Response({"response": rapport_response})
            direct = tool_call.get('direct_answer',
                msg(lang, "direct_default"))
            return Response({"response": direct})

        valid_tools = ['get_kpis', 'get_demandes', 'get_offres', 'get_marche',
                       'get_potentialites', 'get_recrutement', 'get_matching']
        if tool_name not in valid_tools:
            return Response({"response": msg(lang, "tool_not_identified")})

        params = fix_params(tool_call.get('params', {}))

        # ── Étape 2 : appeler l'endpoint interne ─────────────────────
        data = call_internal_endpoint(tool_name, params)

        if is_data_empty(data):
            # Essayer le RAG en fallback
            rapport_response = handle_rapport_question(user_message, lang)
            if rapport_response:
                return Response({"response": rapport_response})
            region = params.get('region', params.get('commune', params.get('departement', '')))
            domaine = params.get('domaine', '')
            if lang == "en":
                lieu_info = f" for {region}" if region else ""
                domaine_info = f" in {domaine}" if domaine else ""
            else:
                lieu_info = f" pour {region}" if region else ""
                domaine_info = f" en {domaine}" if domaine else ""
            return Response({"response": msg(lang, "no_data_template").format(lieu_info=lieu_info, domaine_info=domaine_info)})

        # ── Étape 3 : formuler la réponse ────────────────────────────
        # Si question hybride → combiner API + RAG
        if question_type == 'both':
            hybrid_response = handle_hybrid_question(user_message, data, tool_name, lang)
            if hybrid_response:
                return Response({"response": hybrid_response})

        # Réponse data classique
        truncated_json = truncate_data(data)
        messages_step3 = [
            {"role": "system", "content": response_prompt_for(lang)},
            {"role": "user", "content": f"Question: {user_message}\n\nDonnées:\n{truncated_json}\n\nRespond in the same language as the user question."}
        ]
        final_response = call_groq_api(messages_step3, max_tokens=512)

        if final_response.strip().startswith('{'):
            messages_retry = [
                {"role": "system", "content": "Return plain natural text only (no JSON), in the same language as the user's question."},
                {"role": "user", "content": f"Rephrase naturally from these data:\n{truncated_json}"}
            ]
            final_response = call_groq_api(messages_retry, max_tokens=512)

        return Response({"response": final_response})

    except Exception as e:
        error_msg = str(e)
        if "Limite" in error_msg:
            return Response({"response": msg(lang, "rate_limit")}, status=status.HTTP_429_TOO_MANY_REQUESTS)
        return Response({"response": msg(lang, "generic_error")}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ═══════════════════════════════════════════════════════════════════════
# COMPARAISON MULTI-RÉGIONS
# ═══════════════════════════════════════════════════════════════════════

def handle_comparison(user_message, regions, lang="fr"):
    try:
        msg_lower = user_message.lower()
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

        if regions == 'ALL':
            data = call_internal_endpoint(tool_name, {})
            if isinstance(data, dict) and not is_data_empty(data):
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
                return Response({"response": msg(lang, "comparison_no_data")})
        else:
            summaries = {}
            for region in regions:
                data = call_internal_endpoint(tool_name, {'region': region})
                if isinstance(data, dict) and not is_data_empty(data):
                    summaries[region] = slim_data(data, max_items=MAX_LIST_ITEMS_COMPARISON)
                else:
                    summaries[region] = {"info": "Aucune information disponible"}
            comparison_json = json.dumps(summaries, ensure_ascii=False)

        if len(comparison_json) > MAX_DATA_CHARS:
            if regions != 'ALL':
                for region in summaries:
                    if isinstance(summaries[region], dict) and 'info' not in summaries[region]:
                        summaries[region] = {k: v for k, v in summaries[region].items() if k in SUMMARY_KEYS or k == 'distribution'}
                comparison_json = json.dumps(summaries, ensure_ascii=False)
        if len(comparison_json) > MAX_DATA_CHARS:
            comparison_json = comparison_json[:MAX_DATA_CHARS] + '...'

        messages = [
            {"role": "system", "content": response_prompt_for(lang)},
            {"role": "user", "content": f"Question: {user_message}\n\nDonnées:\n{comparison_json}\n\nCompare results clearly and rank best to worst when possible. Use the user's language."}
        ]
        response = call_groq_api(messages, max_tokens=512)
        return Response({"response": response})

    except Exception:
        return Response({"response": msg(lang, "comparison_error")}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)