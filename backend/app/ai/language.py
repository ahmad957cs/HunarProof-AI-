import re
PASHTO_CHARS = set("ټډړږښګڼېۍړې")
def detect_language(text: str) -> str:
    if not text or not text.strip():
        return "unknown"
    if any(c in PASHTO_CHARS for c in text):
        return "ps"
    arabic = len(re.findall(r"[\u0600-\u06FF\u0750-\u077F]", text))
    latin = len(re.findall(r"[A-Za-z]", text))
    if arabic > 10 and arabic >= latin:
        # Urdu-specific letters
        return "ur"
    if latin:
        return "en"
    return "unknown"
