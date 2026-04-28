"""
index_rapport.py — Indexation du rapport PDF pour le RAG

Usage:
    cd backend
    python index_rapport.py data/rapport.pdf

Ce script :
1. Extrait le texte du PDF page par page
2. Découpe en chunks de ~500 mots avec chevauchement
3. Génère les embeddings avec sentence-transformers (multilingual)
4. Sauvegarde dans chat/rapport_index.json
"""

import os
import sys
import json
import re
import fitz  # PyMuPDF
import numpy as np

# ── Configuration ────────────────────────────────────────────────────
CHUNK_SIZE = 500        # Mots par chunk
CHUNK_OVERLAP = 100     # Mots de chevauchement entre chunks
MODEL_NAME = 'sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2'
OUTPUT_FILE = os.path.join(os.path.dirname(__file__), 'chat', 'rapport_index.json')


def extract_text_from_pdf(pdf_path):
    """Extrait le texte du PDF page par page"""
    print(f"Extraction du PDF: {pdf_path}")
    doc = fitz.open(pdf_path)
    pages = []
    for i, page in enumerate(doc):
        text = page.get_text()
        if text.strip():
            pages.append({
                'page': i + 1,
                'text': text.strip()
            })
    doc.close()
    print(f"  → {len(pages)} pages extraites")
    return pages


def clean_text(text):
    """Nettoie le texte extrait du PDF"""
    # Supprimer les retours à la ligne multiples
    text = re.sub(r'\n{3,}', '\n\n', text)
    # Supprimer les espaces multiples
    text = re.sub(r' {2,}', ' ', text)
    # Supprimer les en-têtes/pieds de page répétitifs (numéros de page isolés)
    text = re.sub(r'^\d{1,3}\s*$', '', text, flags=re.MULTILINE)
    return text.strip()


def chunk_text(pages, chunk_size=CHUNK_SIZE, overlap=CHUNK_OVERLAP):
    """Découpe le texte en chunks avec chevauchement"""
    print("Découpage en chunks...")
    chunks = []

    for page_info in pages:
        text = clean_text(page_info['text'])
        words = text.split()

        if len(words) <= chunk_size:
            # Page courte → un seul chunk
            chunks.append({
                'text': text,
                'page': page_info['page'],
                'word_count': len(words)
            })
        else:
            # Page longue → découper avec chevauchement
            start = 0
            while start < len(words):
                end = min(start + chunk_size, len(words))
                chunk_words = words[start:end]
                chunk_text = ' '.join(chunk_words)

                chunks.append({
                    'text': chunk_text,
                    'page': page_info['page'],
                    'word_count': len(chunk_words)
                })

                start += chunk_size - overlap

    print(f"  → {len(chunks)} chunks créés")
    return chunks


def generate_embeddings(chunks):
    """Génère les embeddings pour chaque chunk"""
    print(f"Chargement du modèle {MODEL_NAME}...")
    from sentence_transformers import SentenceTransformer
    model = SentenceTransformer(MODEL_NAME)

    texts = [c['text'] for c in chunks]
    print(f"Génération des embeddings pour {len(texts)} chunks...")
    embeddings = model.encode(texts, show_progress_bar=True, normalize_embeddings=True)

    # Convertir en listes pour JSON
    for i, chunk in enumerate(chunks):
        chunk['embedding'] = embeddings[i].tolist()

    print(f"  → Embeddings générés (dimension: {embeddings.shape[1]})")
    return chunks


def save_index(chunks, output_file=OUTPUT_FILE):
    """Sauvegarde l'index dans un fichier JSON"""
    os.makedirs(os.path.dirname(output_file), exist_ok=True)

    index = {
        'model': MODEL_NAME,
        'dimension': len(chunks[0]['embedding']) if chunks else 0,
        'total_chunks': len(chunks),
        'chunks': chunks
    }

    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(index, f, ensure_ascii=False)

    size_mb = os.path.getsize(output_file) / (1024 * 1024)
    print(f"  → Index sauvegardé: {output_file} ({size_mb:.1f} Mo)")
    return output_file


def main():
    if len(sys.argv) < 2:
        print("Usage: python index_rapport.py <chemin_vers_rapport.pdf>")
        print("Exemple: python index_rapport.py data/rapport.pdf")
        sys.exit(1)

    pdf_path = sys.argv[1]
    if not os.path.exists(pdf_path):
        print(f"Erreur: fichier introuvable: {pdf_path}")
        sys.exit(1)

    # Pipeline d'indexation
    pages = extract_text_from_pdf(pdf_path)
    chunks = chunk_text(pages)
    chunks = generate_embeddings(chunks)
    output = save_index(chunks)

    print(f"\n✅ Indexation terminée!")
    print(f"   Fichier: {output}")
    print(f"   Chunks: {len(chunks)}")
    print(f"\n   Le chatbot peut maintenant répondre aux questions sur le rapport.")


if __name__ == '__main__':
    main()