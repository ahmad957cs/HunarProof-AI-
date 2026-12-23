import os, re, shutil
from pathlib import Path

ACTIVITIES = {
 "site survey": ["site survey","survey","shading","roof assessment","load calculation"],
 "mounting": ["mounting","mount","rail","bracket","frame","structure","panel installation","installed panels"],
 "wiring": ["wiring","wire","cable","connector","mc4","dc cable","ac cable","earthing","grounding"],
 "inverter configuration": ["inverter","configuration","commissioning","battery","charge controller"],
 "testing": ["testing","test","multimeter","voltage","continuity","insulation","polarity"],
 "safety": ["safety","ppe","harness","isolate","lockout","hazard"],
 "maintenance": ["maintenance","cleaning","fault","troubleshoot","repair"],
}
TOOLS = ["multimeter","drill","spanner","wrench","screwdriver","crimping tool","wire stripper","ladder","harness","clamp meter","torque wrench","spirit level","tape measure"]
TASKS = ["installed","connected","configured","tested","inspected","measured","mounted","wired","commissioned","repaired","surveyed"]

def keyword_extract(text):
    low = (text or "").lower()
    activities = [k for k, words in ACTIVITIES.items() if any(w in low for w in words)]
    tools = [t for t in TOOLS if t in low]
    tasks = [t for t in TASKS if re.search(rf"\b{t}\b", low)]
    return activities, tools, tasks

def extract_file(path, mime, description=""):
    """Returns dict: text, status_note, shows, suggests, unverified, error, source_label.
    Never fabricates OCR/STT output."""
    ext = Path(path).suffix.lower() if path else ""
    shows, suggests, unverified, error = [], [], [], ""
    text, label = "", "file"
    try:
        if ext == ".pdf":
            from pypdf import PdfReader
            reader = PdfReader(path)
            text = "\n".join((p.extract_text() or "") for p in reader.pages).strip()
            label = "pdf_text"
            if not text:
                error = "No extractable text in PDF (scanned PDFs need OCR, which may be unavailable)."
        elif ext == ".docx":
            import docx
            doc = docx.Document(path)
            text = "\n".join(p.text for p in doc.paragraphs).strip()
            label = "docx_text"
        elif ext in (".jpg", ".jpeg", ".png"):
            from PIL import Image
            with Image.open(path) as im:
                im.verify()
            ocr_text, ocr_status = _try_ocr(path)
            if ocr_text:
                text, label = ocr_text, "ocr"
                shows = ["Text visible in image was read by OCR; see extracted_text."]
            else:
                label = "ocr_unavailable"
                error = ocr_status
                shows = []
                suggests = [f"Worker description suggests: {description}"] if description else []
                unverified = ["Image contents were not independently verified (OCR unavailable).",
                              "Who performed the work, when, and to what standard cannot be confirmed from this image alone."]
                text = description or ""
                if description:
                    label = "ocr_unavailable_description_used"
        elif ext in (".mp3", ".wav", ".m4a"):
            stt_text, stt_status = _try_stt(path)
            if stt_text:
                text, label = stt_text, "transcription"
            else:
                label = "transcription_unavailable_description_used" if description else "transcription_unavailable"
                error = stt_status
                text = description or ""
                unverified = ["Audio was not transcribed; any text shown is the worker-provided description, clearly labelled as such."]
        elif ext in (".txt", ".md"):
            text = Path(path).read_text(errors="ignore"); label = "plain_text"
        else:
            text = description or ""; label = "description_only"
    except Exception as e:  # corrupt file etc — transparent failure
        error = f"Extraction failed: {type(e).__name__}: {e}"
        text = description or ""
        label = "extraction_failed_description_used" if description else "extraction_failed"
    if description and label in ("pdf_text", "docx_text", "plain_text") and description not in text:
        text = (text + "\n[Worker description] " + description).strip()
    activities, tools, tasks = keyword_extract(text)
    return {"text": text, "source_label": label, "shows": shows, "suggests": suggests,
            "unverified": unverified, "error": error, "activities": activities, "tools": tools, "tasks": tasks}

def _try_ocr(path):
    try:
        import pytesseract
    except ImportError:
        return "", "ocr_unavailable: pytesseract is not installed; image text was not read."
    if not shutil.which("tesseract"):
        return "", "ocr_unavailable: tesseract binary not found; image text was not read."
    try:
        from PIL import Image
        return pytesseract.image_to_string(Image.open(path)).strip(), ""
    except Exception as e:
        return "", f"ocr_unavailable: OCR failed ({e})."

def _try_stt(path):
    try:
        import whisper  # optional, not in requirements
    except ImportError:
        return "", "transcription_unavailable: no speech-to-text engine (whisper) is installed; audio was not transcribed."
    try:
        model = whisper.load_model(os.getenv("WHISPER_MODEL", "base"))
        return model.transcribe(path)["text"].strip(), ""
    except Exception as e:
        return "", f"transcription_unavailable: transcription failed ({e})."
