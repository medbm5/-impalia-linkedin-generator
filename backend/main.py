import hashlib
import json
import time
from typing import AsyncGenerator, Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, field_validator
from dotenv import load_dotenv

from cache import cache
from llm import generate_linkedin_content, stream_linkedin_content, SUPPORTED_MODELS, DEFAULT_MODEL
from stats import stats

load_dotenv()

app = FastAPI(title="LinkedIn Post Generator API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class GenerateRequest(BaseModel):
    description: str
    brief: str
    tone: Literal["professionnel", "inspirant", "conversationnel", "expert"]
    length: Literal["court", "standard", "complet"] = "standard"
    language: Literal["fr", "en"] = "fr"
    model: str = DEFAULT_MODEL

    @field_validator("description")
    @classmethod
    def validate_description(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("La description ne peut pas être vide.")
        if len(v) > 2000:
            raise ValueError("La description ne peut pas dépasser 2000 caractères.")
        return v

    @field_validator("brief")
    @classmethod
    def validate_brief(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Le brief ne peut pas être vide.")
        if len(v) > 500:
            raise ValueError("Le brief ne peut pas dépasser 500 caractères.")
        return v

    @field_validator("model")
    @classmethod
    def validate_model(cls, v: str) -> str:
        if v not in SUPPORTED_MODELS:
            raise ValueError(f"Modèle non supporté. Valeurs acceptées : {', '.join(sorted(SUPPORTED_MODELS))}")
        return v


def _cache_key(description: str, brief: str, tone: str, length: str, language: str, model: str) -> str:
    return hashlib.sha256(f"{description}|{brief}|{tone}|{length}|{language}|{model}".encode()).hexdigest()


@app.post("/generate")
async def generate_post(request: GenerateRequest):
    t0 = time.perf_counter()
    try:
        key = _cache_key(request.description, request.brief, request.tone, request.length, request.language, request.model)

        cached = cache.get(key)
        if cached is not None:
            stats.record(
                tone=request.tone,
                length=request.length,
                language=request.language,
                model=request.model,
                total_latency_ms=(time.perf_counter() - t0) * 1000,
                cache_hit=True,
            )
            return {**cached, "cached": True}

        result = await generate_linkedin_content(
            request.description, request.brief, request.tone, request.length, request.language, request.model
        )

        prompt_tokens = result.pop("_prompt_tokens", 0)
        completion_tokens = result.pop("_completion_tokens", 0)
        llm_latency_ms = result.pop("_llm_latency_ms", 0.0)

        cache.set(key, result)

        stats.record(
            tone=request.tone,
            length=request.length,
            language=request.language,
            model=request.model,
            total_latency_ms=(time.perf_counter() - t0) * 1000,
            cache_hit=False,
            llm_latency_ms=llm_latency_ms,
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
        )

        return {**result, "cached": False}

    except HTTPException:
        raise
    except Exception:
        stats.record(
            tone=request.tone,
            length=request.length,
            language=request.language,
            model=request.model,
            total_latency_ms=(time.perf_counter() - t0) * 1000,
            cache_hit=False,
            error=True,
        )
        raise HTTPException(status_code=503, detail="Service IA temporairement indisponible")


@app.post("/generate/stream")
async def generate_post_stream(request: GenerateRequest):
    t0 = time.perf_counter()
    key = _cache_key(request.description, request.brief, request.tone, request.length, request.language, request.model)

    async def event_stream() -> AsyncGenerator[str, None]:
        try:
            cached = cache.get(key)
            if cached is not None:
                stats.record(
                    tone=request.tone,
                    length=request.length,
                    language=request.language,
                    model=request.model,
                    total_latency_ms=(time.perf_counter() - t0) * 1000,
                    cache_hit=True,
                )
                yield f"data: {json.dumps({**cached, 'type': 'done', 'cached': True})}\n\n"
                return

            async for event in stream_linkedin_content(
                request.description, request.brief, request.tone, request.length, request.language, request.model
            ):
                if event["type"] == "done":
                    prompt_tokens = event.pop("_prompt_tokens", 0)
                    completion_tokens = event.pop("_completion_tokens", 0)
                    llm_latency_ms = event.pop("_llm_latency_ms", 0.0)
                    content = {
                        "linkedin_post": event["linkedin_post"],
                        "intention_note": event["intention_note"],
                    }
                    cache.set(key, content)
                    stats.record(
                        tone=request.tone,
                        length=request.length,
                        language=request.language,
                        model=request.model,
                        total_latency_ms=(time.perf_counter() - t0) * 1000,
                        cache_hit=False,
                        llm_latency_ms=llm_latency_ms,
                        prompt_tokens=prompt_tokens,
                        completion_tokens=completion_tokens,
                    )
                    yield f"data: {json.dumps({**content, 'type': 'done', 'cached': False})}\n\n"
                else:
                    yield f"data: {json.dumps(event)}\n\n"

        except Exception:
            stats.record(
                tone=request.tone,
                length=request.length,
                language=request.language,
                model=request.model,
                total_latency_ms=(time.perf_counter() - t0) * 1000,
                cache_hit=False,
                error=True,
            )
            yield f"data: {json.dumps({'type': 'error', 'message': 'Service IA temporairement indisponible'})}\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.get("/stats")
async def get_stats():
    return {**stats.snapshot(), "cache": cache.info()}
