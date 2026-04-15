# backend/test_chatbot.py
import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from chat.views import call_groq_api, call_internal_endpoint, truncate_data, SYSTEM_PROMPT
import json

# =============================================================
# ETAPE 2 : Tester l'appel endpoint interne (le bug principal)
# =============================================================
print('=== ETAPE 2 : Appel endpoint interne ===')
try:
    data = call_internal_endpoint('get_kpis', {})
    print('Data:', str(data)[:500])
except Exception as e:
    print('ERREUR etape 2:', e)
    print('>> As-tu bien modifie call_internal_endpoint dans chat/views.py ?')
    exit()

# =============================================================
# ETAPE 1 : Tester identification outil par Groq
# =============================================================
print('\n=== ETAPE 1 : Identification outil ===')
try:
    response1 = call_groq_api([
        {'role': 'system', 'content': SYSTEM_PROMPT},
        {'role': 'user', 'content': 'Question: Quel est le taux NEET a Dakar ?\n\nReponds UNIQUEMENT avec un JSON.'}
    ], max_tokens=256)
    print('Reponse LLM:', response1)

    json_start = response1.find('{')
    json_end = response1.rfind('}') + 1
    if json_start != -1 and json_end > json_start:
        tool_call = json.loads(response1[json_start:json_end])
        print('JSON parse OK:', tool_call)
    else:
        print('ERREUR: pas de JSON dans la reponse')
except Exception as e:
    print('ERREUR etape 1:', e)

# =============================================================
# ETAPE 3 : Tester reponse finale avec vraies donnees
# =============================================================
print('\n=== ETAPE 3 : Reponse finale avec vraies donnees ===')
try:
    # Utiliser les vraies donnees KPI
    truncated = truncate_data(data)
    print('Donnees tronquees (longueur):', len(truncated))

    response3 = call_groq_api([
        {'role': 'system', 'content': SYSTEM_PROMPT},
        {'role': 'user', 'content': 'Question: Quels sont les indicateurs nationaux ?'},
        {'role': 'assistant', 'content': 'Donnees recuperees via get_kpis: ' + truncated},
        {'role': 'user', 'content': 'Formule une reponse claire et concise en francais. Utilise uniquement les chiffres fournis. N\'invente rien.'}
    ], max_tokens=512)
    print('Reponse finale:', response3)
except Exception as e:
    print('ERREUR etape 3:', e)

print('\n=== TEST TERMINE ===')