"""Supabase access. Every function returns a NEW client.

A Supabase client remembers the signed-in user, so sharing one between
requests could leak one person's session into another's.
"""
import os

from dotenv import load_dotenv
from supabase import Client, ClientOptions, create_client

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))


class ConfigError(RuntimeError):
    """Raised when backend/.env is missing required Supabase settings."""


def _is_placeholder(value: str) -> bool:
    lower = value.lower()
    return (
        not value
        or "your-project" in lower
        or "your-real" in lower
        or "sb_publishable_xxxx" in lower
        or "<" in value
        or ">" in value
    )


def _settings():
    url = os.getenv("SUPABASE_URL", "").strip()
    key = os.getenv("SUPABASE_PUBLISHABLE_KEY", "").strip()
    if _is_placeholder(url) or _is_placeholder(key):
        raise ConfigError(
            "Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in backend/.env"
        )
    return url, key


def auth_client() -> Client:
    """Client for sign-in, token checks and password changes."""
    url, key = _settings()
    return create_client(
        url, key,
        options=ClientOptions(auto_refresh_token=False, persist_session=False),
    )


def user_client(access_token: str) -> Client:
    """Client that queries the database AS the signed-in user.

    Row Level Security therefore applies to every query, even if this API
    had a bug. No secret (service role) key is needed anywhere.
    """
    client = auth_client()
    client.postgrest.auth(access_token)
    return client
