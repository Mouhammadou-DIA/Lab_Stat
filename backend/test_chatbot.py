# backend/test_chat.py
import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from chat.views import call_groq_api, call_internal_endpoint, truncate_data
import json

print('=== ETAPE 1 : Appel Groq ===')
try:
    response1 = call_groq_api([
        {'role': 'system', 'content': 'Retourne un JSON: {"tool": "get_kpis", "params": {}}'},
        {'role': 'user', 'content': 'Indicateurs nationaux'}
    ], max_tokens=256)
    print('Reponse LLM:', response1)
except Exception as e:
    print('ERREUR etape 1:', e)

print('\n=== ETAPE 2 : Appel endpoint interne ===')
try:
    data = call_internal_endpoint('get_kpis', {})
    print('Data OK:', str(data)[:300])
except Exception as e:
    print('ERREUR etape 2:', e)

print('\n=== ETAPE 3 : Reponse finale ===')
try:
    truncated = truncate_data(data)
    response3 = call_groq_api([
        {'role': 'user', 'content': 'Question: Indicateurs nationaux ?'},
        {'role': 'assistant', 'content': 'Donnees: ' + truncated},
        {'role': 'user', 'content': 'Formule une reponse claire en francais.'}
    ], max_tokens=512)
    print('Reponse finale:', response3)
except Exception as e:
    print('ERREUR etape 3:', e)