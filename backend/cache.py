import os
import time


class InMemoryCache:
    """
    SHA-256-keyed in-memory cache with lazy TTL expiry.
    No background thread — expired entries are evicted on read or on size().
    """

    def __init__(self, ttl_seconds: int | None = None) -> None:
        self._ttl = ttl_seconds if ttl_seconds is not None else int(
            os.environ.get("CACHE_TTL_SECONDS", "3600")
        )
        # key -> {"v": value, "exp": monotonic expiry timestamp}
        self._store: dict[str, dict] = {}

    def get(self, key: str):
        entry = self._store.get(key)
        if entry is None:
            return None
        if time.monotonic() > entry["exp"]:
            del self._store[key]
            return None
        return entry["v"]

    def set(self, key: str, value) -> None:
        self._store[key] = {"v": value, "exp": time.monotonic() + self._ttl}

    def size(self) -> int:
        """Return the count of live entries, pruning expired ones in the process."""
        now = time.monotonic()
        expired = [k for k, e in self._store.items() if now > e["exp"]]
        for k in expired:
            del self._store[k]
        return len(self._store)

    def info(self) -> dict:
        return {
            "live_entries": self.size(),
            "ttl_seconds": self._ttl,
            "algorithm": "SHA-256",
            "key_fields": ["description", "brief", "tone", "length", "language", "model"],
        }


cache = InMemoryCache()
