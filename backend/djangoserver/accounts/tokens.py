from django.conf import settings
from django.core import signing

EMAIL_VERIFY_SALT = "accounts.email-verify"


class EmailTokenError(Exception):
    pass


def make_email_verification_token(user) -> str:
    return signing.dumps(
        {"uid": user.pk, "email": user.email},
        salt=EMAIL_VERIFY_SALT,
        compress=True,
    )


def parse_email_verification_token(token: str) -> dict:
    max_age = getattr(settings, "EMAIL_VERIFICATION_MAX_AGE", 60 * 60 * 24 * 3)
    try:
        data = signing.loads(
            token,
            salt=EMAIL_VERIFY_SALT,
            max_age=max_age,
        )
    except signing.SignatureExpired as exc:
        raise EmailTokenError("Verification link has expired. Request a new one.") from exc
    except signing.BadSignature as exc:
        raise EmailTokenError("Verification link is invalid.") from exc
    except Exception as exc:
        raise EmailTokenError("Verification link is invalid.") from exc

    if not isinstance(data, dict) or "uid" not in data or "email" not in data:
        raise EmailTokenError("Verification link is invalid.")
    return data
