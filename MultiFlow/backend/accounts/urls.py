from django.urls import path
from accounts.views import (
    RegisterView,
    VerifyEmailView,
    ResendVerificationView,
    LoginView,
    RefreshTokenView,
    LogoutView,
    ForgotPasswordView,
    ResetPasswordView,
    ChangePasswordView,
    UserProfileMeView,
    UserByMovieFlowIdView,
)

urlpatterns = [
    # Auth endpoints (both with and without trailing slash for proxy compatibility)
    path('auth/register/', RegisterView.as_view(), name='auth-register'),
    path('auth/register', RegisterView.as_view()),
    path('auth/verify-email/', VerifyEmailView.as_view(), name='auth-verify-email'),
    path('auth/verify-email', VerifyEmailView.as_view()),
    path('auth/resend-verification/', ResendVerificationView.as_view(), name='auth-resend-verification'),
    path('auth/resend-verification', ResendVerificationView.as_view()),
    path('auth/login/', LoginView.as_view(), name='auth-login'),
    path('auth/login', LoginView.as_view()),
    path('auth/refresh/', RefreshTokenView.as_view(), name='auth-refresh'),
    path('auth/refresh', RefreshTokenView.as_view()),
    path('auth/logout/', LogoutView.as_view(), name='auth-logout'),
    path('auth/logout', LogoutView.as_view()),
    path('auth/forgot-password/', ForgotPasswordView.as_view(), name='auth-forgot-password'),
    path('auth/forgot-password', ForgotPasswordView.as_view()),
    path('auth/reset-password/', ResetPasswordView.as_view(), name='auth-reset-password'),
    path('auth/reset-password', ResetPasswordView.as_view()),
    path('auth/change-password/', ChangePasswordView.as_view(), name='auth-change-password'),
    path('auth/change-password', ChangePasswordView.as_view()),

    # Profile endpoints
    path('profile/me/', UserProfileMeView.as_view(), name='profile-me'),
    path('profile/me', UserProfileMeView.as_view()),
    path('users/by-movieflow-id/<str:movieflow_id>/', UserByMovieFlowIdView.as_view(), name='users-by-movieflow-id'),
    path('users/by-movieflow-id/<str:movieflow_id>', UserByMovieFlowIdView.as_view()),
]
