import os
from .extraction import extract_file, keyword_extract
from .language import detect_language
from .mapping import map_evidence_to_criterion
from .summary import deterministic_summary

class BaseProvider:
    name = "base"
    def extract(self, path, mime, description=""): raise NotImplementedError
    def map_criterion(self, text, criterion): raise NotImplementedError
    def summarise(self, *a): raise NotImplementedError

class DeterministicLocalProvider(BaseProvider):
    name = "deterministic_local"
    status_note = "Deterministic local keyword pipeline; no external AI service was used."
    def extract(self, path, mime, description=""):
        r = extract_file(path, mime, description)
        r["language"] = detect_language(r["text"])
        r["provider"] = self.name; r["provider_note"] = self.status_note
        return r
    def map_criterion(self, text, criterion):
        return map_evidence_to_criterion(text, criterion)
    def summarise(self, worker_name, profile, evidence, gap):
        return deterministic_summary(worker_name, profile, evidence, gap)

class ExternalProviderStub(DeterministicLocalProvider):
    """Configured via AI_PROVIDER=external. Without a key (or a real client
    integration) it transparently falls back to the deterministic provider."""
    name = "external_stub_fallback"
    def __init__(self):
        if not os.getenv("AI_API_KEY"):
            self.status_note = "AI_PROVIDER=external but AI_API_KEY is missing; fell back to deterministic local provider. No external AI call was made."
        else:
            self.status_note = "External provider is a stub in this MVP; fell back to deterministic local provider. No external AI call was made."

def get_provider():
    provider = os.getenv("AI_PROVIDER", "deterministic").lower()
    if provider in ("external", "openai", "groq"):
        return ExternalProviderStub()
    return DeterministicLocalProvider()
