"""
TV-show discovery service.

Same pattern as movie_service: thin wrappers around the TMDB client with
caching and adult-content filtering.
"""

from .cache_utils import DETAIL_TTL, POPULAR_TTL, TRENDING_TTL, cache_key, get_cached_or_fetch
from .tmdb_client import tmdb_client, TMDBError
from .mock_data import get_fallback_tv, FALLBACK_TV


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _filter_adult(data: dict) -> dict:
    """Remove entries where adult=True from the 'results' list in *data*."""
    if "results" in data and isinstance(data["results"], list):
        data = dict(data)
        data["results"] = [item for item in data["results"] if not item.get("adult", False)]
    return data


def _safe_fetch(fetch_fn, fallback_fn):
    """Safely fetch from TMDB or return fallback data when TMDB fails."""
    try:
        return _filter_adult(fetch_fn())
    except TMDBError:
        return fallback_fn()


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def get_trending_tv(time_window: str = "day", page: int = 1) -> dict:
    key = cache_key("trending", "tv", time_window, page)
    return get_cached_or_fetch(
        key,
        lambda: _safe_fetch(
            lambda: tmdb_client.get(f"/trending/tv/{time_window}", params={"page": page}),
            lambda: get_fallback_tv(page=page)
        ),
        TRENDING_TTL,
    )


def get_popular_tv(page: int = 1) -> dict:
    key = cache_key("popular", "tv", page)
    return get_cached_or_fetch(
        key,
        lambda: _safe_fetch(
            lambda: tmdb_client.get("/tv/popular", params={"page": page}),
            lambda: get_fallback_tv(page=page)
        ),
        POPULAR_TTL,
    )


def get_top_rated_tv(page: int = 1) -> dict:
    key = cache_key("top_rated", "tv", page)
    return get_cached_or_fetch(
        key,
        lambda: _safe_fetch(
            lambda: tmdb_client.get("/tv/top_rated", params={"page": page}),
            lambda: get_fallback_tv(page=page)
        ),
        POPULAR_TTL,
    )


def get_on_the_air_tv(page: int = 1) -> dict:
    key = cache_key("on_the_air", "tv", page)
    return get_cached_or_fetch(
        key,
        lambda: _safe_fetch(
            lambda: tmdb_client.get("/tv/on_the_air", params={"page": page}),
            lambda: get_fallback_tv(page=page)
        ),
        POPULAR_TTL,
    )


def get_tv_detail(tmdb_id: int) -> dict:
    key = cache_key("detail", "tv", tmdb_id)
    def fetch():
        try:
            return tmdb_client.get(
                f"/tv/{tmdb_id}",
                params={"append_to_response": "recommendations,credits"},
            )
        except TMDBError:
            for show in FALLBACK_TV:
                if show["id"] == tmdb_id:
                    return {**show, "recommendations": {"results": []}, "credits": {"cast": [], "crew": []}}
            return {**FALLBACK_TV[0], "id": tmdb_id, "recommendations": {"results": []}, "credits": {"cast": [], "crew": []}}
    return get_cached_or_fetch(key, fetch, DETAIL_TTL)
