"""PII Middleware — redação reversível de CPF para proteger dados sensíveis do LLM.

Problema:
  O CPF do usuário não deve trafegar para a API da OpenAI (risco de logging/treinamento).
  Porém, a ferramenta `consultar_pedido_por_cpf` precisa do CPF real para consultar o banco.

Solução — Token Reversível:
  1. redact(session_id, text)       → substitui CPF por [CPF_N], armazena mapeamento
  2. restore_token(session_id, tok) → resolve [CPF_N] → CPF original
  3. restore_all(session_id, text)  → restaura todos os tokens no texto

Fluxo:
  Usuário: "CPF 123.456.789-00"
           ↓ redact()
  LLM vê:  "CPF [CPF_1]"         ← nunca chega à OpenAI
           ↓ tool call com "[CPF_1]"
           ↓ restore_token() via ContextVar (thread-safe)
  API:     recebe "12345678900"   ← CPF real só no servidor
           ↓ finalize: restore_all()
  Usuário: resposta natural (token substituído se aparecer)

O mapeamento {token: cpf_real} existe apenas em memória do servidor —
nunca é serializado, logado nem enviado a serviços externos.
"""
from __future__ import annotations

import re
from contextvars import ContextVar

# ── CPF regex ─────────────────────────────────────────────────────────────────
# Aceita: 123.456.789-00 | 12345678900 | 123 456 789 00 | 123.456.789.00
_CPF_PATTERN = re.compile(
    r'\b\d{3}[\.\s]?\d{3}[\.\s]?\d{3}[\-\.\s]?\d{2}\b'
)

# Tokens produzidos por este middleware
_TOKEN_PATTERN = re.compile(r'\[CPF_\d+\]')

# ── ContextVar para session_id ────────────────────────────────────────────────
# Setado em run_chat() antes de invocar o grafo; lido pelo tool durante execução.
# Uso de ContextVar garante thread-safety em ambientes async (asyncio + uvicorn).
current_session_id: ContextVar[str] = ContextVar('pii_session_id', default='')

# ── Mapa de PII por sessão ────────────────────────────────────────────────────
# { session_id: { "[CPF_1]": "12345678900", ... } }
_pii_maps: dict[str, dict[str, str]] = {}


# ── Helpers ───────────────────────────────────────────────────────────────────

def _clean_cpf(raw: str) -> str:
    """Remove pontuação e espaços, retorna apenas os 11 dígitos."""
    return re.sub(r'[^\d]', '', raw)


# ── API pública ───────────────────────────────────────────────────────────────

def redact(session_id: str, text: str) -> str:
    """Substitui toda ocorrência de CPF no texto por um token session-scoped.

    CPFs idênticos (mesmos 11 dígitos) recebem o mesmo token dentro da sessão,
    permitindo que o LLM raciocine de forma consistente entre turnos.

    Exemplo:
        redact("sess1", "Meu CPF é 123.456.789-00")
        → "Meu CPF é [CPF_1]"
    """
    if not text:
        return text

    session_map = _pii_maps.setdefault(session_id, {})
    # Mapa inverso: cpf_clean → token (para reutilizar tokens do mesmo CPF)
    cpf_to_token: dict[str, str] = {cpf: tok for tok, cpf in session_map.items()}

    def _replace(match: re.Match) -> str:
        raw = match.group(0)
        clean = _clean_cpf(raw)
        if clean not in cpf_to_token:
            idx = len(session_map) + 1
            token = f'[CPF_{idx}]'
            session_map[token] = clean
            cpf_to_token[clean] = token
        return cpf_to_token[clean]

    return _CPF_PATTERN.sub(_replace, text)


def restore_token(session_id: str, token: str) -> str:
    """Resolve um único token [CPF_N] de volta ao CPF original (11 dígitos).

    Se o valor não for um token reconhecido, retorna o valor sem alteração
    (tolerância a CPFs já limpos passados diretamente).

    Exemplo:
        restore_token("sess1", "[CPF_1]") → "12345678900"
        restore_token("sess1", "12345678900") → "12345678900"  # passthrough
    """
    session_map = _pii_maps.get(session_id, {})
    return session_map.get(token, token)


def restore_all(session_id: str, text: str) -> str:
    """Substitui todos os tokens [CPF_N] encontrados no texto pelo CPF original.

    Usado em finalize() para restaurar a resposta antes de exibir ao usuário.
    É um no-op se não houver tokens no texto.
    """
    if not text:
        return text
    session_map = _pii_maps.get(session_id, {})
    if not session_map:
        return text

    def _replace(match: re.Match) -> str:
        return session_map.get(match.group(0), match.group(0))

    return _TOKEN_PATTERN.sub(_replace, text)


def cleanup_session(session_id: str) -> None:
    """Remove o mapeamento PII de uma sessão encerrada.

    Opcional — chame quando a sessão expirar para liberar memória.
    O mapa é pequeno (poucos tokens por sessão), então o impacto é baixo.
    """
    _pii_maps.pop(session_id, None)
