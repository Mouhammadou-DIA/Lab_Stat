"""
chat/rag.py — Module RAG pour la recherche dans le rapport indexé

Fonctions :
- load_index() : charge l'index du rapport
- search_rapport(query, top_k) : cherche les chunks les plus pertinents
- is_rapport_question(query) : détermine si la question concerne le rapport
"""

import os
import json
import numpy as np

# ── Configuration ────────────────────────────────────────────────────
INDEX_FILE = os.path.join(os.path.dirname(__file__), 'rapport_index.json')
TOP_K = 4  # Nombre de chunks à retourner
SIMILARITY_THRESHOLD = 0.3  # Seuil minimum de similarité

# Cache du modèle et de l'index
_model = None
_index = None


def load_index():
    """Charge l'index du rapport depuis le fichier JSON"""
    global _index
    if _index is not None:
        return _index

    if not os.path.exists(INDEX_FILE):
        return None

    with open(INDEX_FILE, 'r', encoding='utf-8') as f:
        _index = json.load(f)

    # Convertir les embeddings en numpy arrays
    for chunk in _index['chunks']:
        chunk['embedding'] = np.array(chunk['embedding'], dtype=np.float32)

    return _index


def get_model():
    """Charge le modèle d'embeddings (avec cache)"""
    global _model
    if _model is not None:
        return _model
    try:
        from sentence_transformers import SentenceTransformer
        index = load_index()
        model_name = index['model'] if index else 'sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2'
        _model = SentenceTransformer(model_name)
        return _model
    except ImportError:
        return None


def search_rapport(query, top_k=TOP_K):
    index = load_index()
    if not index or not index['chunks']:
        return None

    model = get_model()
    if model is None:
        # Fallback : recherche par mots-clés simple
        return search_by_keywords(query, index, top_k)

    query_embedding = model.encode([query], normalize_embeddings=True)[0]
    results = []
    for chunk in index['chunks']:
        similarity = float(np.dot(query_embedding, chunk['embedding']))
        if similarity >= SIMILARITY_THRESHOLD:
            results.append({'text': chunk['text'], 'page': chunk['page'], 'score': round(similarity, 4)})
    results.sort(key=lambda x: x['score'], reverse=True)
    return results[:top_k] if results else None


def search_by_keywords(query, index, top_k=TOP_K):
    """Recherche simple par mots-clés quand le modèle n'est pas disponible"""
    query_words = set(query.lower().split())
    results = []
    for chunk in index['chunks']:
        text_lower = chunk['text'].lower()
        score = sum(1 for w in query_words if w in text_lower) / max(len(query_words), 1)
        if score > 0.2:
            results.append({'text': chunk['text'], 'page': chunk['page'], 'score': round(score, 4)})
    results.sort(key=lambda x: x['score'], reverse=True)
    return results[:top_k] if results else None


def is_rapport_question(query):
    """
    Détermine si la question concerne le rapport ou les données API.

    Retourne:
        'rapport' si la question porte sur le rapport/contexte/analyse
        'data' si la question porte sur des données chiffrées
        'both' si la question pourrait bénéficier des deux sources
    """
    query_lower = query.lower()

    # Mots-clés qui indiquent une question sur le rapport
    rapport_keywords = [
        'rapport', 'document', 'étude', 'etude', 'analyse', 'analyser',
        'méthodologie', 'methodologie', 'méthode', 'methode',
        'recommandation', 'recommander', 'conclusion', 'conclure',
        'contexte', 'introduction', 'objectif', 'résumé', 'resume',
        'chapitre', 'section', 'partie', 'paragraphe',
        'auteur', 'source', 'référence', 'reference',
        'pourquoi', 'comment expliquer', 'quelle est la cause',
        'que dit', 'que propose', 'que recommande',
        'selon le rapport', 'dans le rapport', 'le rapport dit',
        'stratégie', 'politique', 'plan', 'programme',
        'définition', 'definition', 'signifie', 'signification',
        'problématique', 'problematique', 'enjeu', 'défi',
        'historique', 'évolution', 'tendance',
        'cadre', 'théorique', 'theorique', 'conceptuel',
    ]

    # Mots-clés qui indiquent une question data
    data_keywords = [
        'taux', 'neet', 'combien', 'nombre', 'total',
        'pourcentage', '%', 'statistique',
        'offre', 'demande', 'filière', 'filiere',
        'commune', 'région', 'region',
        'indicateur', 'kpi', 'matching',
        'recrutement', 'emploi', 'salaire',
        'comparer', 'compare', 'classement',
    ]

    rapport_score = sum(1 for kw in rapport_keywords if kw in query_lower)
    data_score = sum(1 for kw in data_keywords if kw in query_lower)

    if rapport_score > 0 and data_score > 0:
        return 'both'
    elif rapport_score > 0:
        return 'rapport'
    else:
        return 'data'


def format_context(results):
    """Formate les résultats de recherche en contexte pour le LLM"""
    if not results:
        return ""

    context_parts = []
    for i, r in enumerate(results, 1):
        context_parts.append(f"[Extrait {i}, page {r['page']}]\n{r['text']}")

    return "\n\n---\n\n".join(context_parts)