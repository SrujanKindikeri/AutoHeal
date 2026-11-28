"""
Centralized Apple-White Email Service for MovieFlow.
Renders responsive Apple-inspired HTML templates and matching plain-text alternatives
for all transactional communications, ensuring deliverability and consistency.
"""

import logging
from typing import Dict, Any, Optional
from datetime import datetime

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.utils import timezone

logger = logging.getLogger(__name__)


def get_frontend_url() -> str:
    """Return the normalized frontend URL without trailing slashes."""
    return getattr(settings, 'FRONTEND_URL', 'http://localhost:3000').rstrip('/')


def get_default_from_email() -> str:
    """Return the configured default sender email address."""
    return getattr(settings, 'DEFAULT_FROM_EMAIL', 'MovieFlow <lifeflow4u.support@gmail.com>')


def render_email_content(template_name: str, context: Dict[str, Any]) -> tuple[str, str]:
    """
    Renders both HTML and plain-text versions of an email template.
    Returns (html_content, text_content).
    """
    enriched_context = {
        'frontend_url': get_frontend_url(),
        'support_email': getattr(settings, 'SUPPORT_EMAIL', 'lifeflow4u.support@gmail.com'),
        'current_year': timezone.now().year,
        **context
    }

    html_template = f"emails/{template_name}.html"
    text_template = f"emails/{template_name}.txt"

    html_content = render_to_string(html_template, enriched_context)
    text_content = render_to_string(text_template, enriched_context).strip()

    return html_content, text_content


def send_templated_email(
    template_name: str,
    subject: str,
    recipient_email: str,
    context: Dict[str, Any],
    fail_silently: bool = False
) -> bool:
    """
    Renders and delivers a dual-format (HTML + Plain-Text) email with strict MIME formatting.
    """
    if not recipient_email or not recipient_email.strip():
        logger.warning("send_templated_email called without a valid recipient_email.")
        return False

    recipient_email = recipient_email.strip().lower()

    try:
        enriched_context = {**context, 'recipient_email': recipient_email}
        html_content, text_content = render_email_content(template_name, enriched_context)
        from_email = get_default_from_email()

        msg = EmailMultiAlternatives(
            subject=subject,
            body=text_content,
            from_email=from_email,
            to=[recipient_email]
        )
        msg.attach_alternative(html_content, "text/html")
        msg.send(fail_silently=fail_silently)

        logger.info("Successfully delivered email '%s' [%s] to %s", subject, template_name, recipient_email)
        return True
    except Exception as e:
        logger.error("Failed to deliver email [%s] to %s: %s (%s)", template_name, recipient_email, type(e).__name__, str(e))
        if not fail_silently:
            raise
        return False


# ==============================================================================
# Transactional Email Dispatchers
# ==============================================================================

def send_welcome_email(user) -> bool:
    """Send Apple-styled welcome email upon user registration or verification."""
    user_name = getattr(user, 'full_name', '') or user.username or "MovieFlow Member"
    movieflow_id = getattr(user, 'movieflow_id', '') or user.username
    subject = "Welcome to MovieFlow — Watch Together. Listen Together."

    context = {
        'user_name': user_name,
        'movieflow_id': movieflow_id,
        'action_url': f"{get_frontend_url()}/together",
        'action_label': "Explore MovieFlow",
        'badge_text': "Welcome to MovieFlow",
    }
    return send_templated_email('welcome', subject, user.email, context, fail_silently=True)


def send_verification_email(user, token_str: str, expires_in_hours: Optional[int] = None) -> bool:
    """Send Apple-styled email verification link."""
    if expires_in_hours is None:
        expires_in_hours = int(getattr(settings, 'EMAIL_VERIFICATION_TOKEN_EXPIRY_HOURS', 24))
    user_name = getattr(user, 'full_name', '') or user.username or "Member"
    movieflow_id = getattr(user, 'movieflow_id', '') or user.username
    verify_url = f"{get_frontend_url()}/verify-email?token={token_str}"
    subject = "Verify your MovieFlow account"

    context = {
        'user_name': user_name,
        'movieflow_id': movieflow_id,
        'action_url': verify_url,
        'action_label': "Verify Email Address",
        'expires_in_hours': expires_in_hours,
        'badge_text': "Account Verification",
    }
    return send_templated_email('verify_email', subject, user.email, context, fail_silently=True)


def send_password_reset_email(user, token_str: str, expires_in_hours: int = 1) -> bool:
    """Send Apple-styled password reset request."""
    user_name = getattr(user, 'full_name', '') or user.username or "Member"
    reset_url = f"{get_frontend_url()}/reset-password?token={token_str}"
    subject = "Reset your MovieFlow password"

    context = {
        'user_name': user_name,
        'action_url': reset_url,
        'action_label': "Reset Password",
        'expires_in_hours': expires_in_hours,
        'badge_text': "Security Request",
    }
    return send_templated_email('password_reset', subject, user.email, context, fail_silently=True)


def send_password_changed_email(user) -> bool:
    """Send security confirmation after a password change."""
    user_name = getattr(user, 'full_name', '') or user.username or "Member"
    subject = "Your MovieFlow password was updated"

    context = {
        'user_name': user_name,
        'changed_time': timezone.now().strftime("%B %d, %Y at %I:%M %p UTC"),
        'action_url': f"{get_frontend_url()}/login",
        'action_label': "Sign In to MovieFlow",
        'badge_text': "Security Confirmation",
    }
    return send_templated_email('password_changed', subject, user.email, context, fail_silently=True)


def send_room_invitation_email(invitation) -> bool:
    """
    Sends a tailored Apple-styled invitation email for Watch Together, Listen Together,
    or Scheduled rooms, and records delivery tracking status on the invitation model.
    """
    recipient_email = invitation.email
    if not recipient_email and invitation.invitee:
        recipient_email = invitation.invitee.email

    if not recipient_email:
        logger.warning("No recipient email found for RoomInvitation %s", invitation.id)
        return False

    room = invitation.room
    inviter = invitation.inviter
    inviter_name = getattr(inviter, 'full_name', '') or inviter.username
    recipient_name = getattr(invitation.invitee, 'full_name', '') or (invitation.invitee.username if invitation.invitee else "")
    invitation_url = f"{get_frontend_url()}/invitations/{invitation.token}"
    expires_str = invitation.expires_at.strftime("%B %d, %Y at %I:%M %p UTC")

    scheduled_str = ""
    is_scheduled = bool(room.scheduled_start_time and room.scheduled_start_time > timezone.now())
    if room.scheduled_start_time:
        scheduled_str = room.scheduled_start_time.strftime("%B %d, %Y at %I:%M %p UTC")

    # Select specialized template
    if is_scheduled:
        template_name = "scheduled_room_invitation"
        room_type_display = "Watch Together" if room.room_type == "movie" else "Listen Together"
        subject = f"{inviter_name} invited you to a scheduled session on MovieFlow"
        action_label = "View Invitation"
    elif room.room_type == "music":
        template_name = "listen_together_invitation"
        room_type_display = "Listen Together"
        subject = f"{inviter_name} invited you to Listen Together on MovieFlow"
        action_label = "Join Listen Together"
    else:
        template_name = "watch_together_invitation"
        room_type_display = "Watch Together"
        subject = f"{inviter_name} invited you to Watch Together on MovieFlow"
        action_label = "Join Watch Together"

    context = {
        'inviter_name': inviter_name,
        'recipient_name': recipient_name,
        'room_name': room.name,
        'room_type_display': room_type_display,
        'content_title': room.content_title or "",
        'scheduled_start_time': scheduled_str,
        'action_url': invitation_url,
        'action_label': action_label,
        'expires_at': expires_str,
        'badge_text': room_type_display,
    }

    try:
        success = send_templated_email(template_name, subject, recipient_email, context, fail_silently=False)
        if success:
            invitation.email_sent = True
            invitation.email_delivery_status = 'sent'
            invitation.email_sent_at = timezone.now()
            invitation.save(update_fields=['email_sent', 'email_delivery_status', 'email_sent_at', 'updated_at'])
            return True
    except Exception as e:
        logger.error("Failed to send room invitation email for %s: %s", invitation.id, str(e))
        invitation.email_delivery_status = 'failed'
        invitation.save(update_fields=['email_delivery_status', 'updated_at'])
        return False

    return False


def send_room_reminder_email(user, room, scheduled_time: Optional[datetime] = None, time_remaining_display: str = "in 15 minutes") -> bool:
    """Send reminder for an upcoming scheduled room."""
    user_name = getattr(user, 'full_name', '') or user.username or "Member"
    host_name = getattr(room.host, 'full_name', '') or room.host.username if room.host else "Host"
    subject = f"Starting soon: {room.name} on MovieFlow"
    room_url = f"{get_frontend_url()}/{'music-rooms' if room.room_type == 'music' else 'rooms'}/{room.id}"

    sched_str = ""
    if scheduled_time:
        sched_str = scheduled_time.strftime("%B %d, %Y at %I:%M %p UTC")
    elif room.scheduled_start_time:
        sched_str = room.scheduled_start_time.strftime("%B %d, %Y at %I:%M %p UTC")

    context = {
        'user_name': user_name,
        'host_name': host_name,
        'room_name': room.name,
        'content_title': room.content_title or "",
        'scheduled_start_time': sched_str,
        'time_remaining_display': time_remaining_display,
        'action_url': room_url,
        'action_label': "Enter Room",
        'badge_text': f"Starting {time_remaining_display}",
    }
    return send_templated_email('room_reminder', subject, user.email, context, fail_silently=True)


def send_room_update_email(user, room, message: str, update_type: str = "Room Update") -> bool:
    """Send notification when a room's schedule, media, or settings are updated."""
    user_name = getattr(user, 'full_name', '') or user.username or "Member"
    host_name = getattr(room.host, 'full_name', '') or room.host.username if room.host else "Host"
    subject = f"Update on {room.name} — MovieFlow"
    room_url = f"{get_frontend_url()}/{'music-rooms' if room.room_type == 'music' else 'rooms'}/{room.id}"

    context = {
        'user_name': user_name,
        'host_name': host_name,
        'room_name': room.name,
        'update_type': update_type,
        'update_message': message,
        'action_url': room_url,
        'action_label': "View Room",
        'badge_text': update_type,
    }
    return send_templated_email('room_update', subject, user.email, context, fail_silently=True)


def send_security_notice_email(
    user,
    notice_title: str,
    notice_details: str,
    ip_address: Optional[str] = None,
    location_display: Optional[str] = None
) -> bool:
    """Send security alert for unrecognized logins, password changes, or API token generation."""
    user_name = getattr(user, 'full_name', '') or user.username or "Member"
    subject = f"Security Notice: {notice_title} — MovieFlow"

    context = {
        'user_name': user_name,
        'notice_title': notice_title,
        'notice_details': notice_details,
        'action_time': timezone.now().strftime("%B %d, %Y at %I:%M %p UTC"),
        'ip_address': ip_address or "",
        'location_display': location_display or "",
        'action_url': f"{get_frontend_url()}/settings/security",
        'action_label': "Review Security Settings",
        'badge_text': "Security Alert",
    }
    return send_templated_email('account_security_notice', subject, user.email, context, fail_silently=True)
