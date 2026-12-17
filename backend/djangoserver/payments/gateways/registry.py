from django.conf import settings

from .base import PaymentGatewayError
from .esewa import EsewaGateway
from .khalti import KhaltiGateway
from .sandbox import SandboxGateway
from .stripe import StripeGateway

GATEWAY_CLASSES = {
    gateway.code: gateway
    for gateway in (SandboxGateway, KhaltiGateway, EsewaGateway, StripeGateway)
}


def get_gateway(code: str):
    gateway_class = GATEWAY_CLASSES.get(code)
    if not gateway_class:
        raise PaymentGatewayError("Unknown payment gateway.", status_code=400)

    configs = getattr(settings, "PAYMENT_GATEWAYS", {}) or {}
    config = configs.get(code) or {}
    if not config.get("enabled", False):
        raise PaymentGatewayError(
            f"{gateway_class.name} is not enabled.",
            status_code=400,
        )
    return gateway_class(config)


def list_gateways():
    configs = getattr(settings, "PAYMENT_GATEWAYS", {}) or {}
    available = []
    for code, gateway_class in GATEWAY_CLASSES.items():
        config = configs.get(code) or {}
        if not config.get("enabled", False):
            continue
        gateway = gateway_class(config)
        available.append(
            {
                "code": gateway.code,
                "name": gateway.name,
                "configured": gateway.is_configured(),
                "methods": [
                    {"code": method.code, "label": method.label}
                    for method in gateway.methods
                ],
            }
        )
    return available
