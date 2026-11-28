import secrets
import string
import logging
from django.core.mail import send_mail
from django.conf import settings

logger = logging.getLogger(__name__)


def is_safe_internal_redirect(url: str) -> bool:
    """
    Return True only if `url` is a safe internal redirect destination.

    Rules (all must hold):
    - Non-empty string
    - Starts with exactly one `/` (not `//`)
    - Does not contain `://`
    """
    if not url or not isinstance(url, str):
        return False
    if not url.startswith('/'):
        return False
    if url.startswith('//'):
        return False
    if '://' in url:
        return False
    return True

MOVIEFLOW_ID_ALPHABET = string.ascii_uppercase + string.digits

def generate_random_movieflow_code(length=8) -> str:
    """Generate 8 random uppercase alphanumeric characters."""
    return ''.join(secrets.choice(MOVIEFLOW_ID_ALPHABET) for _ in range(length))

def generate_movieflow_id(user_model=None, max_retries=15) -> str:
    """
    Generate a unique MovieFlow ID with format MF-XXXXXXXX.
    Ensures uniqueness against existing records with collision retry logic.
    """
    if user_model is None:
        from django.contrib.auth import get_user_model
        user_model = get_user_model()

    for attempt in range(max_retries):
        code = generate_random_movieflow_code(8)
        candidate = f"MF-{code}"
        if not user_model.objects.filter(movieflow_id=candidate).exists():
            return candidate

    raise RuntimeError("Failed to generate a unique MovieFlow ID after maximum retries.")

def generate_secure_token(nbytes=48) -> str:
    """Generate a cryptographically secure URL-safe token."""
    return secrets.token_urlsafe(nbytes)

def send_verification_email(user, token_str: str, expires_in_hours: int = 24) -> bool:
    """Send an Apple-White styled email verification link."""
    from movieflow.emails import send_verification_email as _send
    return _send(user, token_str, expires_in_hours=expires_in_hours)

def send_password_reset_email(user, token_str: str) -> bool:
    """Send an Apple-White styled password reset link."""
    from movieflow.emails import send_password_reset_email as _send
    return _send(user, token_str)
