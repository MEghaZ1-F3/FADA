import re
from django.contrib.auth import get_user_model
from .models import UserStrike, ModerationLog

User = get_user_model()

# Basic keyword filter - project prototype
BAD_WORDS = [
    "abusiveword1",
    "abusiveword2",
    "abusiveword3",
]


def check_message(user, message):
    text = message.lower()

    detected = [
        word for word in BAD_WORDS
        if re.search(r"\b" + re.escape(word) + r"\b", text)
    ]

    if not detected:
        return True, "Message approved."

    record, created = UserStrike.objects.get_or_create(user=user)

    record.strike_count += 1

    if record.strike_count >= 3:
        record.is_suspended = True
        user.is_active = False
        user.save(update_fields=["is_active"])

    record.save()

    ModerationLog.objects.create(
        user=user,
        message=message,
        reason="Abusive language detected"
    )

    return False, (
        f"Abusive language detected. "
        f"Strike {record.strike_count}/3."
    )
