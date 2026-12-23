import re
STOP = set("the and for with from that this are was were has have had will can all any per via into onto using use used work worker evidence demonstrate demonstrates ability able".split())
SYNONYMS = {
 "photovoltaic": ["solar","pv","panel"], "panel": ["module","solar"], "module": ["panel"],
 "mount": ["mounting","installed","rail","bracket","frame"], "mounting": ["mount","rail","bracket"],
 "wire": ["wiring","cable","connector"], "wiring": ["wire","cable","mc4"],
 "inverter": ["inverter","commissioning"], "test": ["testing","multimeter","voltage","measured"],
 "testing": ["test","multimeter","voltage"], "safety": ["ppe","harness","hazard","isolate"],
 "survey": ["shading","roof","load"], "earth": ["earthing","grounding"], "earthing": ["grounding"],
 "battery": ["battery","charge"], "inspect": ["inspected","inspection","checked"],
}
LIMITATIONS = ["No independent verification of this evidence has been performed.",
               "AI keyword mapping is advisory only; confidence is not proof of competence.",
               "An assessor must review the original evidence before any decision."]

def tokens(text):
    return [t for t in re.findall(r"[a-z][a-z\-]{2,}", (text or "").lower()) if t not in STOP]

def map_evidence_to_criterion(text, criterion):
    crit_text = f"{criterion.description} {criterion.required_evidence or ''} {criterion.unit.title if criterion.unit else ''}"
    crit_tokens = set(tokens(crit_text))
    text_low = (text or "").lower()
    matched = []
    for t in sorted(crit_tokens):
        variants = [t] + SYNONYMS.get(t, [])
        if any(re.search(rf"\b{re.escape(v)}", text_low) for v in variants):
            matched.append(t)
    score = len(matched) / max(len(crit_tokens), 1)
    # Absolute matched count matters too for short criteria
    if len(matched) >= 6 or score >= 0.45:
        status = "partially_supported"
    elif len(matched) >= 3 or score >= 0.22:
        status = "potentially_relevant"
    elif len(matched) >= 1:
        status = "additional_evidence_required"
    else:
        status = "not_enough_information"
    confidence = round(min(0.85, 0.15 + score * 0.9 + min(len(matched), 8) * 0.03), 3) if matched else 0.05
    extract = ""
    sentences = re.split(r"(?<=[.!?\n])\s+", text or "")
    for s in sentences:
        if any(m in s.lower() for m in matched):
            extract = s.strip()[:500]; break
    if matched:
        explanation = (f"Evidence mentions {', '.join(matched[:8])}, which overlap with this demo criterion. "
                       f"This suggests possible relevance only; it does not prove the criterion is met.")
    else:
        explanation = "No meaningful keyword overlap was found between this evidence and this demo criterion."
    return {"status": status, "explanation": explanation, "supporting_extract": extract,
            "confidence": confidence, "limitations": list(LIMITATIONS), "matched_keywords": matched, "score": round(score, 3)}
