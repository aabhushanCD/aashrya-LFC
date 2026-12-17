from django.db import migrations
from django.utils import timezone


def backfill_existing_users(apps, schema_editor):
    User = apps.get_model("accounts", "User")
    now = timezone.now()
    for user in User.objects.all():
        changed_fields = []
        if not user.email_verified:
            user.email_verified = True
            changed_fields.append("email_verified")
        if user.email_verified_at is None:
            user.email_verified_at = now
            changed_fields.append("email_verified_at")
        if changed_fields:
            user.save(update_fields=changed_fields)


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0005_user_email_verified_user_email_verified_at_and_more"),
    ]

    operations = [
        migrations.RunPython(backfill_existing_users, migrations.RunPython.noop),
    ]
