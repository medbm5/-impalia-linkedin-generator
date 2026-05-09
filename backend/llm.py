import json
import os
import re
import time
from typing import AsyncGenerator

from openai import AsyncOpenAI, OpenAIError

from prompts import SYSTEM_PROMPT, build_user_prompt

_client: AsyncOpenAI | None = None


def _get_client() -> AsyncOpenAI:
    global _client
    if _client is None:
        _client = AsyncOpenAI()  # reads OPENAI_API_KEY from env at first request
    return _client


SUPPORTED_MODELS = {
    "gpt-4o",
    "gpt-4o-mini",
    "gpt-4.1",
    "gpt-4.1-mini",
}
DEFAULT_MODEL = "gpt-4o"

_MAX_TOKENS: dict[str, int] = {
    "court":    900,
    "standard": 1400,
    "complet":  2100,
}

# Matches the start of the linkedin_post value in the partial JSON stream
_POST_START_RE = re.compile(r'"linkedin_post"\s*:\s*"')


def _extract_post_progress(accumulated: str) -> str | None:
    """
    Pull the linkedin_post value out of a partially-streamed JSON string.
    Handles common JSON escape sequences; stops at the first unescaped closing quote.
    Returns None until the opening quote of the value has arrived.
    """
    m = _POST_START_RE.search(accumulated)
    if not m:
        return None

    i = m.end()
    chars: list[str] = []
    escapes = {'"': '"', "n": "\n", "t": "\t", "r": "\r", "\\": "\\", "/": "/", "b": "\b", "f": "\f"}
    while i < len(accumulated):
        c = accumulated[i]
        if c == "\\" and i + 1 < len(accumulated):
            nc = accumulated[i + 1]
            chars.append(escapes.get(nc, nc))
            i += 2
            continue
        if c == '"':
            break   # reached the closing quote — value is complete
        chars.append(c)
        i += 1
    return "".join(chars)


async def generate_linkedin_content(
    description: str, brief: str, tone: str, length: str = "standard", language: str = "fr",
    model: str = DEFAULT_MODEL,
) -> dict:
    """
    Non-streaming call. Returns content + internal timing/token metadata.

    Returned keys:
      linkedin_post, intention_note          — for the client
      _prompt_tokens, _completion_tokens,
      _llm_latency_ms                        — stripped by main.py, fed to stats
    """
    t0 = time.perf_counter()
    try:
        response = await _get_client().chat.completions.create(
            model=model,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": build_user_prompt(description, brief, tone, length, language)},
            ],
            temperature=0.8,
            max_tokens=_MAX_TOKENS.get(length, 1400),
        )
    except OpenAIError as exc:
        raise RuntimeError(f"OpenAI error: {exc}") from exc

    llm_latency_ms = (time.perf_counter() - t0) * 1000

    raw = response.choices[0].message.content or ""
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"Invalid JSON from model: {raw[:200]}") from exc

    if "linkedin_post" not in data or "intention_note" not in data:
        raise RuntimeError(f"Unexpected response shape: {list(data.keys())}")

    usage = response.usage
    return {
        "linkedin_post": str(data["linkedin_post"]),
        "intention_note": str(data["intention_note"]),
        "_prompt_tokens": usage.prompt_tokens if usage else 0,
        "_completion_tokens": usage.completion_tokens if usage else 0,
        "_llm_latency_ms": round(llm_latency_ms, 1),
    }


async def stream_linkedin_content(
    description: str, brief: str, tone: str, length: str = "standard", language: str = "fr",
    model: str = DEFAULT_MODEL,
) -> AsyncGenerator[dict, None]:
    """
    Streaming call. Yields dicts:
      {"type": "post_delta", "text": "<post so far>"}   — as the post accumulates
      {"type": "done", "linkedin_post": ...,
       "intention_note": ..., "_prompt_tokens": int,
       "_completion_tokens": int, "_llm_latency_ms": float}
    Raises RuntimeError on any failure.
    """
    t0 = time.perf_counter()
    try:
        stream = await _get_client().chat.completions.create(
            model=model,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": build_user_prompt(description, brief, tone, length, language)},
            ],
            temperature=0.8,
            max_tokens=_MAX_TOKENS.get(length, 1400),
            stream=True,
            stream_options={"include_usage": True},
        )
    except OpenAIError as exc:
        raise RuntimeError(f"OpenAI error: {exc}") from exc

    accumulated = ""
    last_post_len = -1
    prompt_tokens = 0
    completion_tokens = 0

    async for chunk in stream:
        # Usage arrives in the final chunk when stream_options.include_usage=True
        if chunk.usage:
            prompt_tokens = chunk.usage.prompt_tokens or 0
            completion_tokens = chunk.usage.completion_tokens or 0

        if not chunk.choices:
            continue
        delta = chunk.choices[0].delta.content
        if not delta:
            continue

        accumulated += delta
        post_so_far = _extract_post_progress(accumulated)
        if post_so_far is not None and len(post_so_far) != last_post_len:
            last_post_len = len(post_so_far)
            yield {"type": "post_delta", "text": post_so_far}

    llm_latency_ms = (time.perf_counter() - t0) * 1000

    try:
        data = json.loads(accumulated)
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"Invalid JSON from model: {accumulated[:200]}") from exc

    if "linkedin_post" not in data or "intention_note" not in data:
        raise RuntimeError(f"Unexpected response shape: {list(data.keys())}")

    yield {
        "type": "done",
        "linkedin_post": str(data["linkedin_post"]),
        "intention_note": str(data["intention_note"]),
        "_prompt_tokens": prompt_tokens,
        "_completion_tokens": completion_tokens,
        "_llm_latency_ms": round(llm_latency_ms, 1),
    }
