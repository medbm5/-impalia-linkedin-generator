TONE_GUIDELINES: dict[str, str] = {
    "professionnel": (
        "Ton sobre et structuré. Utilise un vocabulaire précis et des données chiffrées si pertinent. "
        "Évite les emojis. Structure le post avec des flèches (→) ou des numéros. "
        "Cible les managers, dirigeants et décideurs. Termine par une question ouverte."
    ),
    "inspirant": (
        "Ton chaleureux et motivant. Utilise le storytelling (situation initiale → transformation → leçon). "
        "Des emojis sobres sont acceptés (✨, 💡). Langage inclusif ('vous', 'nous'). "
        "Crée une tension émotionnelle dès la première ligne. Termine par une invitation à partager."
    ),
    "conversationnel": (
        "Ton décontracté et authentique, comme si tu parlais à un ami LinkedIn. "
        "Auto-dérision bienvenue, emojis naturels (😅, 👇). Phrases courtes, rythme rapide. "
        "Ancre le récit dans des détails concrets et vrais. Termine par une question directe et curieuse."
    ),
    "expert": (
        "Ton analytique et thought leadership. Commence par une affirmation contre-intuitive ou un chiffre. "
        "Structure en insights numérotés avec sous-titres. Données et sources si possible. "
        "Positionne l'auteur comme référence sectorielle. Invite au débat d'idées en conclusion."
    ),
}

LENGTH_CONSTRAINTS: dict[str, str] = {
    "court":    "entre 400 et 550 caractères (espaces compris) — post court et percutant",
    "standard": "entre 800 et 1 000 caractères (espaces compris) — longueur idéale LinkedIn",
    "complet":  "entre 1 200 et 1 400 caractères (espaces compris) — post long et détaillé",
}

LANGUAGE_INSTRUCTION: dict[str, str] = {
    "fr": "Rédige le post LinkedIn et la note d'intention UNIQUEMENT en français.",
    "en": "Write the LinkedIn post and the intention note ENTIRELY in English.",
}

SYSTEM_PROMPT = """\
Tu es un expert en personal branding et en rédaction de contenu LinkedIn.
Tu rédiges des posts LinkedIn engageants pour des entreprises et des professionnels.

Règles absolues :
- Écris EXCLUSIVEMENT dans la langue indiquée dans le brief utilisateur.
- Respecte STRICTEMENT la contrainte de longueur indiquée dans le brief utilisateur.
- Termine systématiquement par 3 à 5 hashtags pertinents.
- La note d'intention doit faire entre 120 et 180 mots et expliquer les choix éditoriaux \
(accroche, structure, ton, call-to-action, hashtags).
- Réponds UNIQUEMENT avec un objet JSON valide contenant exactement ces deux clés :
  {
    "linkedin_post": "<le post complet>",
    "intention_note": "<la note éditoriale>"
  }
- N'ajoute aucun texte en dehors du JSON.
"""


def build_user_prompt(description: str, brief: str, tone: str, length: str, language: str = "fr") -> str:
    guideline = TONE_GUIDELINES.get(tone, "")
    length_constraint = LENGTH_CONSTRAINTS.get(length, LENGTH_CONSTRAINTS["standard"])
    lang_instruction = LANGUAGE_INSTRUCTION.get(language, LANGUAGE_INSTRUCTION["fr"])
    return f"""\
Génère un post LinkedIn et sa note d'intention éditoriale.

### Langue de rédaction
{lang_instruction}

### Description de l'entreprise
{description}

### Brief du post
{brief}

### Ton demandé : {tone}
{guideline}

### Longueur cible
Le post doit faire {length_constraint}.
"""
