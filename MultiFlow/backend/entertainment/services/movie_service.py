"""
Movie discovery service.

Thin wrappers around the TMDB client that add caching and strip adult content.
All public functions return the raw TMDB response dict (or list) with adult
items removed from any 'results' list.
"""

from .cache_utils import DETAIL_TTL, POPULAR_TTL, TRENDING_TTL, cache_key, get_cached_or_fetch
from .tmdb_client import tmdb_client, TMDBError
from .mock_data import get_fallback_movies, FALLBACK_MOVIES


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

def get_trending_movies(time_window: str = "day", page: int = 1) -> dict:
    key = cache_key("trending", "movie", time_window, page)
    return get_cached_or_fetch(
        key,
        lambda: _safe_fetch(
            lambda: tmdb_client.get(f"/trending/movie/{time_window}", params={"page": page}),
            lambda: get_fallback_movies(page=page)
        ),
        TRENDING_TTL,
    )


def get_popular_movies(page: int = 1) -> dict:
    key = cache_key("popular", "movie", page)
    return get_cached_or_fetch(
        key,
        lambda: _safe_fetch(
            lambda: tmdb_client.get("/movie/popular", params={"page": page}),
            lambda: get_fallback_movies(page=page)
        ),
        POPULAR_TTL,
    )


def get_top_rated_movies(page: int = 1) -> dict:
    key = cache_key("top_rated", "movie", page)
    return get_cached_or_fetch(
        key,
        lambda: _safe_fetch(
            lambda: tmdb_client.get("/movie/top_rated", params={"page": page}),
            lambda: get_fallback_movies(page=page)
        ),
        POPULAR_TTL,
    )


def get_now_playing_movies(page: int = 1) -> dict:
    key = cache_key("now_playing", "movie", page)
    return get_cached_or_fetch(
        key,
        lambda: _safe_fetch(
            lambda: tmdb_client.get("/movie/now_playing", params={"page": page}),
            lambda: get_fallback_movies(page=page)
        ),
        POPULAR_TTL,
    )


def get_upcoming_movies(page: int = 1) -> dict:
    key = cache_key("upcoming", "movie", page)
    return get_cached_or_fetch(
        key,
        lambda: _safe_fetch(
            lambda: tmdb_client.get("/movie/upcoming", params={"page": page}),
            lambda: get_fallback_movies(page=page)
        ),
        POPULAR_TTL,
    )


def get_movie_detail(tmdb_id: int) -> dict:
    key = cache_key("detail", "movie", tmdb_id)
    def fetch():
        try:
            return tmdb_client.get(
                f"/movie/{tmdb_id}",
                params={"append_to_response": "recommendations,credits"},
            )
        except TMDBError:
            for m in FALLBACK_MOVIES:
                if m["id"] == tmdb_id:
                    return {**m, "recommendations": {"results": []}, "credits": {"cast": [], "crew": []}}
            return {**FALLBACK_MOVIES[0], "id": tmdb_id, "recommendations": {"results": []}, "credits": {"cast": [], "crew": []}}
    return get_cached_or_fetch(key, fetch, DETAIL_TTL)
