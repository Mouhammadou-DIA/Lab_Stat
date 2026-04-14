# Chatbot 3FPT — Assistant IA

Assistant conversationnel intelligent pour la plateforme 3FPT, basé sur **Llama-3.1-8B-Instruct** via l'API HuggingFace Inference.

---

## Architecture

```
Utilisateur (React ChatWidget)
    ↓
POST /api/chat/ {"message": "Quel est le taux NEET à Dakar ?"}
    ↓
Backend Django (chat/views.py)
    ├─ 1. System prompt avec description des endpoints
    ├─ 2. Appel Llama-3.1-8B-Instruct (HuggingFace API)
    ├─ 3. LLM identifie l'outil + params → {"tool": "get_marche", "params": {"region": "Dakar"}}
    ├─ 4. Django appelle /api/stats/marche/?region=Dakar
    ├─ 5. JSON résultat → renvoyé au LLM
    └─ 6. LLM formule réponse en français → retour React
    ↓
Affichage dans le widget de chat
```

---

## Configuration

### 1. Obtenir un token HuggingFace

1. Créer un compte sur [HuggingFace](https://huggingface.co/)
2. Aller sur [Settings > Access Tokens](https://huggingface.co/settings/tokens)
3. Créer un nouveau token (type: **Read**)
4. Copier le token (format: `hf_xxxxxxxxxxxxx`)

### 2. Configurer le backend

Ajouter dans `backend/.env` :

```env
HUGGINGFACE_API_TOKEN=hf_your_token_here
```

### 3. Installer les dépendances

```bash
cd backend
pip install -r requirements.txt
```

---

## Utilisation

### Démarrer le backend

```bash
cd backend
python manage.py runserver
```

### Démarrer le frontend

```bash
cd frontend
npm run dev
```

### Tester le chatbot

1. Se connecter à l'application
2. Cliquer sur le bouton flottant en bas à droite (icône message)
3. Poser une question, par exemple :
   - "Quel est le taux NEET à Dakar ?"
   - "Combien d'offres de formation dans la région de Thiès ?"
   - "Quelles sont les filières en déficit ?"
   - "Montre-moi les indicateurs nationaux"

---

## Outils disponibles

Le chatbot peut appeler 7 endpoints différents :

| Outil | Endpoint | Description |
|-------|----------|-------------|
| `get_kpis` | `/api/stats/kpis/` | Indicateurs clés nationaux |
| `get_demandes` | `/api/stats/demandes/` | Statistiques demandes de formation |
| `get_offres` | `/api/stats/offres/` | Statistiques offres de formation |
| `get_marche` | `/api/stats/marche/` | Taux NEET et emploi |
| `get_potentialites` | `/api/stats/potentialites/` | Potentialités économiques |
| `get_recrutement` | `/api/stats/recrutement/` | Besoins en recrutement |
| `get_matching` | `/api/stats/matching/` | Adéquation offres/demandes |

---

## Fonctionnalités

### ✅ Implémenté

- Widget flottant en bas à droite
- Interface de chat simple et intuitive
- Authentification JWT requise
- Appels API stateless (pas d'historique)
- Function calling pour identifier l'endpoint
- Réponses en français naturel
- Gestion des erreurs

### 🚧 Améliorations possibles

- Historique de conversation multi-tours
- Suggestions de questions
- Export des réponses en PDF
- Feedback utilisateur (👍 / 👎)
- Analytics des questions posées
- Cache des réponses fréquentes
- Support multilingue (EN)

---

## Limites

### API HuggingFace Inference (gratuite)

- **Rate limit** : ~1000 requêtes/jour
- **Latence** : 2-5 secondes (cold start possible)
- **Disponibilité** : peut être indisponible si le modèle est en maintenance

### Solutions alternatives

Si les limites sont atteintes :

1. **HuggingFace Pro** ($9/mois) : rate limits plus élevés
2. **Groq API** (gratuit) : Llama-3.1-8B ultra-rapide (~500 tokens/s)
3. **Hébergement local** : charger le modèle sur un serveur avec GPU

---

## Dépannage

### Erreur "HUGGINGFACE_API_TOKEN non configuré"

→ Vérifier que la variable est bien dans `backend/.env`

### Erreur "Model is currently loading"

→ L'API HuggingFace charge le modèle (cold start). Réessayer après 30 secondes.

### Erreur 429 "Rate limit exceeded"

→ Limite de requêtes atteinte. Attendre 24h ou passer à HuggingFace Pro.

### Le chatbot ne répond pas correctement

→ Vérifier les logs Django pour voir la réponse brute du LLM :

```bash
python manage.py runserver --verbosity 2
```

---

## Sécurité

- ✅ Authentification JWT requise
- ✅ Pas d'exécution de code arbitraire
- ✅ Appels API internes uniquement (pas d'accès externe)
- ✅ Validation des paramètres côté backend
- ⚠️ Token HuggingFace à garder secret (ne pas commit dans Git)

---

## Performance

- **Temps de réponse moyen** : 3-5 secondes
- **Taille du modèle** : 8B paramètres (hébergé par HuggingFace)
- **Coût** : Gratuit (API Inference)

---

## Exemples de questions

### Indicateurs nationaux
- "Quels sont les indicateurs clés ?"
- "Combien de demandes de formation au total ?"
- "Combien de communes sont en situation critique ?"

### Taux NEET
- "Quel est le taux NEET à Dakar ?"
- "Quelles sont les régions avec le taux NEET le plus élevé ?"
- "Combien de communes ont un taux NEET supérieur à 60% ?"

### Offres et demandes
- "Combien d'offres de formation dans la région de Thiès ?"
- "Quelles sont les filières les plus demandées ?"
- "Y a-t-il un déficit d'offres en informatique ?"

### Matching
- "Quelles filières sont en tension ?"
- "Quel est le score d'adéquation national ?"
- "Quelles filières manquent d'offres ?"

---

## Contact

Pour toute question ou amélioration, contacter l'équipe 3FPT.
