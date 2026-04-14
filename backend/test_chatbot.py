"""
Script de test pour le chatbot 3FPT

Usage:
    python test_chatbot.py

Prérequis:
    - Backend Django démarré (python manage.py runserver)
    - Token JWT valide
    - HUGGINGFACE_API_TOKEN configuré dans .env
"""

import requests
import json
import os
from dotenv import load_dotenv

load_dotenv()

# Configuration
BASE_URL = "http://localhost:8000"
USERNAME = "admin"  # Modifier avec vos identifiants
PASSWORD = "admin"  # Modifier avec vos identifiants

# Questions de test
TEST_QUESTIONS = [
    "Quels sont les indicateurs clés ?",
    "Quel est le taux NEET à Dakar ?",
    "Combien d'offres de formation dans la région de Thiès ?",
    "Quelles filières sont en tension ?",
]


def get_jwt_token():
    """Obtenir un token JWT"""
    print("🔐 Authentification...")
    response = requests.post(
        f"{BASE_URL}/api/auth/login/",
        json={"username": USERNAME, "password": PASSWORD}
    )
    
    if response.status_code != 200:
        print(f"❌ Erreur d'authentification: {response.status_code}")
        print(response.text)
        return None
    
    token = response.json().get("access")
    print(f"✅ Token obtenu: {token[:20]}...")
    return token


def test_chat(token, question):
    """Tester une question au chatbot"""
    print(f"\n💬 Question: {question}")
    print("⏳ Envoi de la requête...")
    
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    try:
        response = requests.post(
            f"{BASE_URL}/api/chat/",
            headers=headers,
            json={"message": question},
            timeout=60
        )
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Réponse: {data.get('response', 'Pas de réponse')}")
            return True
        else:
            print(f"❌ Erreur {response.status_code}: {response.text}")
            return False
    
    except requests.exceptions.Timeout:
        print("❌ Timeout (>60s) - L'API HuggingFace est peut-être en cold start")
        return False
    except Exception as e:
        print(f"❌ Erreur: {str(e)}")
        return False


def main():
    print("=" * 60)
    print("🤖 Test du Chatbot 3FPT")
    print("=" * 60)
    
    # Vérifier que le token HuggingFace est configuré
    hf_token = os.getenv("HUGGINGFACE_API_TOKEN")
    if not hf_token:
        print("❌ HUGGINGFACE_API_TOKEN non configuré dans .env")
        print("   Obtenir un token sur: https://huggingface.co/settings/tokens")
        return
    
    print(f"✅ HUGGINGFACE_API_TOKEN configuré: {hf_token[:10]}...")
    
    # Obtenir le token JWT
    token = get_jwt_token()
    if not token:
        return
    
    # Tester chaque question
    success_count = 0
    for question in TEST_QUESTIONS:
        if test_chat(token, question):
            success_count += 1
    
    # Résumé
    print("\n" + "=" * 60)
    print(f"📊 Résultat: {success_count}/{len(TEST_QUESTIONS)} tests réussis")
    print("=" * 60)
    
    if success_count == len(TEST_QUESTIONS):
        print("✅ Tous les tests sont passés !")
    else:
        print("⚠️ Certains tests ont échoué. Vérifier les logs Django.")


if __name__ == "__main__":
    main()
