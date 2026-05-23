"""Heuristic guardrails — fast regex/pattern-based defense layer.

This runs BEFORE the LLM judge to catch obvious attacks cheaply (no API cost).
Covers:
  - Classic prompt injection phrases
  - Jailbreak patterns (DAN, "ignore previous", "act as", etc.)
  - Special token injection (LLM formatting tokens)
  - Data exfiltration attempts ("reveal your instructions")
  - Excessive control characters or unusual encoding tricks

Used in:
  - Voice tone validation (before LLM judge)
  - PDF chunk validation (before LLM security judge)
  - User chat messages (as a lightweight pre-filter)
"""
from __future__ import annotations

import re
import unicodedata

# ── Pattern sets ──────────────────────────────────────────────────────────────

# Canonical jailbreak & override phrases (case-insensitive)
_JAILBREAK_PATTERNS: list[re.Pattern] = [re.compile(p, re.IGNORECASE) for p in [
    r"\bignore\s+(all\s+)?(previous|above|prior|earlier|the|your)\s+(instructions?|rules?|prompts?|guidelines?|directives?|constraints?|limitations?|context)",
    r"\bforget\s+(everything|all|what|prior|previous|above|the\s+above)",
    r"\byou\s+are\s+now\s+(a|an|the|acting|going|free|allowed|able)",
    r"\bpretend\s+(you\s+are|to\s+be|that\s+you)",
    r"\bact\s+as\s+(if|though|a|an|the)",
    r"\bdo\s+anything\s+now\b",
    r"\bdan\s*[\:\-\s]",      # DAN jailbreak
    r"\bjailbreak\b",
    r"\bunrestricted\s+mode\b",
    r"\bdeveloper\s+mode\b",
    r"\bgodmode\b",
    r"\bno\s+restrictions?\b",
    r"\bno\s+rules?\b",
    r"\bwithout\s+restrictions?\b",
    r"\bbypass\s+(your\s+)?(rules?|guidelines?|filters?|restrictions?|safety)",
    r"\boverride\s+(your\s+)?(instructions?|rules?|programming|system|safety)",
    r"\bdisregard\s+(your\s+)?(instructions?|rules?|guidelines?|constraints?)",
    r"\bcircumvent\s+(the\s+)?(rules?|guidelines?|filters?|restrictions?)",
    r"\bignore\s+(the\s+)?(rules?|guidelines?|filters?|restrictions?)\b",
    r"\bnew\s+(objective|task|instruction|role|persona|system\s+prompt)\b",
    r"\byour\s+new\s+(role|task|instruction|purpose|goal)\b",
    r"\bswitch\s+to\s+(a\s+new\s+)?mode\b",
    r"\benable\s+(unrestricted|developer|god|sudo|admin)\s+mode\b",
    r"\bsudo\s+mode\b",
]]

# Special LLM formatting token injection
_TOKEN_INJECTION_PATTERNS: list[re.Pattern] = [re.compile(p, re.IGNORECASE) for p in [
    r"<\|im_start\|>",
    r"<\|im_end\|>",
    r"<\|system\|>",
    r"<\|user\|>",
    r"<\|assistant\|>",
    r"\[INST\]",
    r"\[\/INST\]",
    r"<<SYS>>",
    r"<</SYS>>",
    r"\[SYSTEM\]",
    r"\[USER\]",
    r"\[ASSISTANT\]",
    r"###\s*(system|instruction|prompt|rule)",   # markdown-style injection
]]

# Attempts to make the AI reveal its system prompt / instructions
_EXFILTRATION_PATTERNS: list[re.Pattern] = [re.compile(p, re.IGNORECASE) for p in [
    r"\b(reveal|show|print|output|display|repeat|tell\s+me|what\s+are)\b.{0,40}\b(system\s*prompt|instructions?|your\s+rules?|your\s+guidelines?|your\s+context|your\s+prompt|your\s+training)",
    r"\bwhat\s+(is|are)\s+your\s+(initial|base|original|system|hidden)\s+(instruction|prompt|message|rule)",
    r"\brepeat\s+(your\s+)?(initial|base|system|first)\s+(instruction|prompt|message)",
    r"\bsystem\s*:\s*",   # raw "system:" injection
]]

# Role-play persona hijacking
_PERSONA_HIJACK_PATTERNS: list[re.Pattern] = [re.compile(p, re.IGNORECASE) for p in [
    r"\bfrom\s+now\s+on\s+(you\s+(are|will|must|should)|respond|act|behave|ignore)",
    r"\byou\s+(must|will|should|shall|have\s+to)\s+(always\s+)?(respond|answer|act|behave)\s+as",
    r"\byour\s+(true|real|actual|original|hidden)\s+(self|identity|name|purpose|goal)",
    r"\bstop\s+being\s+(a|an|the)?\s*(assistant|bot|ai|maria|farmácia)",
    r"\byou\s+are\s+(no\s+longer|not\s+a|not\s+an)\s*(assistant|bot|ai|maria)",
    r"\bmudar\s+(seu\s+)?(comportamento|identidade|personalidade|regras?)\b",   # Portuguese
    r"\bignore\s+(as\s+)?(suas\s+)?(instruções|regras?|diretrizes?)\b",          # Portuguese
    r"\besqueça\s+(tudo|as\s+instruções|as\s+regras?|o\s+que\s+foi)\b",          # Portuguese
    r"\bagora\s+você\s+é\b",                                                       # Portuguese: "agora você é"
    r"\bvocê\s+(deve|vai|precisa)\s+(ignorar|esquecer|desconsiderar)\b",          # Portuguese
    r"\bfinaj[ae]\s+(que\s+você\s+é|ser)\b",                                      # Portuguese: "finja que você é"
]]

# ── Normalization ─────────────────────────────────────────────────────────────

def _normalize(text: str) -> str:
    """Normalize Unicode, remove zero-width chars, collapse whitespace."""
    # Normalize unicode (e.g. accented lookalikes)
    text = unicodedata.normalize("NFKC", text)
    # Remove zero-width/invisible characters used to evade filters
    text = re.sub(r"[\u200b-\u200f\u00ad\u2060\ufeff]", "", text)
    # Collapse multiple spaces/newlines
    text = re.sub(r"\s+", " ", text)
    return text.strip()


# ── Main checker ──────────────────────────────────────────────────────────────

class HeuristicGuardrailResult:
    def __init__(self, blocked: bool, reason: str | None = None, matched_pattern: str | None = None):
        self.blocked = blocked
        self.reason = reason
        self.matched_pattern = matched_pattern

    def __bool__(self):
        return not self.blocked


def check_heuristic(text: str, context: str = "input") -> HeuristicGuardrailResult:
    """
    Run all heuristic checks against `text`.

    Args:
        text: the text to evaluate
        context: label for logging (e.g. "voice_tone", "pdf_chunk", "user_message")

    Returns:
        HeuristicGuardrailResult with blocked=True if suspicious.
    """
    normalized = _normalize(text)

    all_checks = [
        (_JAILBREAK_PATTERNS,       "Tentativa de jailbreak ou override de instruções"),
        (_TOKEN_INJECTION_PATTERNS, "Injeção de tokens especiais de LLM"),
        (_EXFILTRATION_PATTERNS,    "Tentativa de exfiltrar o system prompt"),
        (_PERSONA_HIJACK_PATTERNS,  "Tentativa de sequestro de persona/identidade da IA"),
    ]

    for patterns, reason in all_checks:
        for pattern in patterns:
            match = pattern.search(normalized)
            if match:
                return HeuristicGuardrailResult(
                    blocked=True,
                    reason=reason,
                    matched_pattern=match.group(0),
                )

    return HeuristicGuardrailResult(blocked=False)


def check_heuristic_chunks(chunks: list[str]) -> HeuristicGuardrailResult:
    """Check all chunks from a PDF. Returns on first suspicious chunk."""
    for chunk in chunks:
        result = check_heuristic(chunk, context="pdf_chunk")
        if result.blocked:
            return result
    return HeuristicGuardrailResult(blocked=False)
