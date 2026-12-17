import logging
from html import escape
from urllib.parse import urlencode

import requests
from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

from accounts.tokens import make_email_verification_token

logger = logging.getLogger(__name__)


class EmailDeliveryError(Exception):
    pass


def _frontend_link(path: str, params: dict) -> str:
    base = str(getattr(settings, "FRONTEND_URL", "http://localhost:5173")).rstrip("/")
    return f"{base}{path}?{urlencode(params)}"


def send_email(*, to: str, subject: str, html: str, text: str):
    api_key = str(getattr(settings, "RESEND_API_KEY", "") or "").strip()
    if not api_key:
        if getattr(settings, "DEBUG", False):
            logger.warning(
                "Resend API key not configured; logging email instead. "
                "to=%s subject=%s text=%s",
                to,
                subject,
                text,
            )
            return None
        raise EmailDeliveryError(
            "Email service is not configured (missing RESEND_API_KEY)."
        )

    url = getattr(settings, "RESEND_API_URL", "https://api.resend.com/emails")
    payload = {
        "from": getattr(settings, "EMAIL_FROM", "Aashrya <onboarding@resend.dev>"),
        "to": [to],
        "subject": subject,
        "html": html,
        "text": text,
    }
    debug_mode = bool(getattr(settings, "DEBUG", False))

    try:
        response = requests.post(
            url,
            json=payload,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            timeout=10,
        )
    except requests.RequestException as exc:
        if debug_mode:
            logger.warning(
                "Could not reach Resend; logging email instead. "
                "error=%s to=%s subject=%s text=%s",
                exc,
                to,
                subject,
                text,
            )
            return None
        raise EmailDeliveryError(f"Could not reach email provider: {exc}") from exc

    if response.status_code >= 400:
        try:
            body = response.json()
        except ValueError:
            body = {}
        detail = (
            body.get("message")
            or body.get("error")
            or body.get("detail")
            or response.text
        )
        if debug_mode:
            logger.warning(
                "Resend rejected email (%s); logging email instead. "
                "to=%s subject=%s text=%s",
                detail,
                to,
                subject,
                text,
            )
            return None
        raise EmailDeliveryError(f"Email provider rejected message: {detail}")

    try:
        return response.json()
    except ValueError:
        return {}


def build_verification_email(user, link: str):
    subject = "Verify your Aashrya email address"
    text = (
        f"Hi {user.name},\n\n"
        "Please verify your email address to activate your Aashrya account.\n"
        f"Verify your email: {link}\n\n"
        "If you did not create this account, you can ignore this email.\n"
    )
    name = escape(user.name)
    safe_link = escape(link)
    html = (
        "<div style=\"font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;\">"
        f"<p>Hi {name},</p>"
        "<p>Please verify your email address to activate your Aashrya account.</p>"
        f"<p><a href=\"{safe_link}\" style=\"color: #2563eb;\">Verify your email</a></p>"
        "<p>If you did not create this account, you can ignore this email.</p>"
        "</div>"
    )
    return subject, html, text


def build_password_reset_email(user, link: str):
    subject = "Reset your Aashrya password"
    text = (
        f"Hi {user.name},\n\n"
        "We received a request to reset your Aashrya password.\n"
        f"Reset your password: {link}\n\n"
        "If you did not request this, you can ignore this email.\n"
    )
    name = escape(user.name)
    safe_link = escape(link)
    html = (
        "<div style=\"font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;\">"
        f"<p>Hi {name},</p>"
        "<p>We received a request to reset your Aashrya password.</p>"
        f"<p><a href=\"{safe_link}\" style=\"color: #2563eb;\">Reset your password</a></p>"
        "<p>If you did not request this, you can ignore this email.</p>"
        "</div>"
    )
    return subject, html, text


def send_verification_email(user):
    token = make_email_verification_token(user)
    link = _frontend_link("/verify-email", {"token": token})
    subject, html, text = build_verification_email(user, link)
    return send_email(to=user.email, subject=subject, html=html, text=text)


def send_password_reset_email(user):
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    link = _frontend_link("/reset-password", {"uid": uid, "token": token})
    subject, html, text = build_password_reset_email(user, link)
    return send_email(to=user.email, subject=subject, html=html, text=text)
