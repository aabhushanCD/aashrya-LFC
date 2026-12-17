from django.db.models import Q

from accounts.models import User
from notifications.models import Notification


def notify(user, message):
    """Create a single notification for a user."""
    if not user:
        return None
    return Notification.objects.create(user=user, message=message)


def notify_many(users, message):
    """Create the same notification for several users in one query."""
    unique_users = {user.pk: user for user in users if user}
    if not unique_users:
        return []
    notifications = [
        Notification(user=user, message=message)
        for user in unique_users.values()
    ]
    Notification.objects.bulk_create(notifications)
    return notifications


def notify_admins(message):
    """Notify every active administrator account."""
    admins = User.objects.filter(
        Q(role="admin") | Q(is_staff=True),
        is_active=True,
    ).distinct()
    return notify_many(admins, message)
