import threading
from collections import deque
from datetime import datetime, timezone

# USD per 1M tokens (input, output)
_PRICING: dict[str, tuple[float, float]] = {
    "gpt-4o":       (2.50, 10.00),
    "gpt-4o-mini":  (0.15,  0.60),
    "gpt-4.1":      (2.00,  8.00),
    "gpt-4.1-mini": (0.40,  1.60),
}


def _p95(values: list[float]) -> float | None:
    if not values:
        return None
    s = sorted(values)
    return round(s[min(int(len(s) * 0.95), len(s) - 1)], 1)


class InMemoryStats:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self.started_at = datetime.now(timezone.utc)

        self.total_requests: int = 0
        self.cache_hits: int = 0
        self.llm_calls: int = 0
        self.errors: int = 0

        self.total_latency_ms: float = 0.0
        self.total_llm_latency_ms: float = 0.0

        self.prompt_tokens: int = 0
        self.completion_tokens: int = 0
        self.cost_input_usd: float = 0.0
        self.cost_output_usd: float = 0.0

        self.by_tone: dict[str, int] = {}
        self.by_length: dict[str, int] = {}
        self.by_language: dict[str, int] = {}
        self.by_model: dict[str, int] = {}

        self._all_latencies: deque[float] = deque(maxlen=500)
        self._llm_latencies: deque[float] = deque(maxlen=500)

    def record(
        self,
        *,
        tone: str,
        length: str,
        language: str,
        model: str,
        total_latency_ms: float,
        cache_hit: bool,
        error: bool = False,
        llm_latency_ms: float = 0.0,
        prompt_tokens: int = 0,
        completion_tokens: int = 0,
    ) -> None:
        with self._lock:
            self.total_requests += 1
            self.total_latency_ms += total_latency_ms
            self._all_latencies.append(total_latency_ms)
            self.by_tone[tone] = self.by_tone.get(tone, 0) + 1
            self.by_length[length] = self.by_length.get(length, 0) + 1
            self.by_language[language] = self.by_language.get(language, 0) + 1
            self.by_model[model] = self.by_model.get(model, 0) + 1

            if error:
                self.errors += 1
            elif cache_hit:
                self.cache_hits += 1
            else:
                self.llm_calls += 1
                self.total_llm_latency_ms += llm_latency_ms
                self._llm_latencies.append(llm_latency_ms)
                self.prompt_tokens += prompt_tokens
                self.completion_tokens += completion_tokens
                input_rate, output_rate = _PRICING.get(model, (0.0, 0.0))
                self.cost_input_usd += prompt_tokens * input_rate / 1_000_000
                self.cost_output_usd += completion_tokens * output_rate / 1_000_000

    def snapshot(self) -> dict:
        with self._lock:
            n = self.total_requests
            llm = self.llm_calls
            uptime = (datetime.now(timezone.utc) - self.started_at).total_seconds()
            total_tokens = self.prompt_tokens + self.completion_tokens
            cost_total = self.cost_input_usd + self.cost_output_usd

            return {
                "server": {
                    "started_at": self.started_at.isoformat(),
                    "uptime_seconds": round(uptime, 1),
                    "available_models": sorted(_PRICING.keys()),
                },
                "requests": {
                    "total": n,
                    "llm_calls": llm,
                    "cache_hits": self.cache_hits,
                    "errors": self.errors,
                    "cache_hit_rate": round(self.cache_hits / n, 4) if n else 0.0,
                    "error_rate": round(self.errors / n, 4) if n else 0.0,
                },
                "latency_ms": {
                    "avg_total": round(self.total_latency_ms / n, 1) if n else 0.0,
                    "avg_llm_only": round(self.total_llm_latency_ms / llm, 1) if llm else 0.0,
                    "p95_total": _p95(list(self._all_latencies)),
                    "p95_llm_only": _p95(list(self._llm_latencies)),
                },
                "tokens": {
                    "prompt_total": self.prompt_tokens,
                    "completion_total": self.completion_tokens,
                    "grand_total": total_tokens,
                    "avg_prompt_per_call": round(self.prompt_tokens / llm, 1) if llm else 0.0,
                    "avg_completion_per_call": round(self.completion_tokens / llm, 1) if llm else 0.0,
                    "avg_total_per_call": round(total_tokens / llm, 1) if llm else 0.0,
                },
                "cost_usd": {
                    "input": round(self.cost_input_usd, 6),
                    "output": round(self.cost_output_usd, 6),
                    "total": round(cost_total, 6),
                    "avg_per_generation": round(cost_total / llm, 6) if llm else 0.0,
                    "pricing_note": "Tarification mixte selon le modèle utilisé",
                },
                "breakdown": {
                    "by_tone": dict(self.by_tone),
                    "by_length": dict(self.by_length),
                    "by_language": dict(self.by_language),
                    "by_model": dict(self.by_model),
                },
            }


stats = InMemoryStats()
