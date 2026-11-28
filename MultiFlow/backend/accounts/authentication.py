from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework.exceptions import AuthenticationFailed

class MovieFlowJWTAuthentication(JWTAuthentication):
    """
    Custom JWT Authentication that strictly enforces user email verification.
    Unverified accounts cannot authenticate against protected API endpoints.
    """
    def get_user(self, validated_token):
        user = super().get_user(validated_token)
        if user and not user.is_email_verified:
            raise AuthenticationFailed(
                detail="Your email address is not verified. Please verify your email before accessing authenticated features.",
                code="account_unverified"
            )
        return user
