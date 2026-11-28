"""
Email Service for MovieFlow Rooms.
Delegates to the centralized Apple-White MovieFlow email service with delivery status tracking.
"""

import logging
from movieflow.emails import send_room_invitation_email as _central_send_room_invitation_email

logger = logging.getLogger(__name__)


def send_room_invitation_email(invitation) -> bool:
    """
    Sends an Apple-White formatted invitation email to the recipient (user or external email address).
    Tracks delivery status on the RoomInvitation model.
    """
    return _central_send_room_invitation_email(invitation)
