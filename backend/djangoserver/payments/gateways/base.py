from abc import ABC, abstractmethod
from dataclasses import dataclass, field


class PaymentGatewayError(Exception):
    """Raised when a gateway cannot be used or a provider request fails."""

    def __init__(self, message, status_code=502):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


@dataclass(frozen=True)
class PaymentMethodOption:
    code: str
    label: str


@dataclass
class InitiationResult:
    provider_payment_id: str = ""
    redirect_url: str = ""
    form_url: str = ""
    form_fields: dict = field(default_factory=dict)
    payload: dict = field(default_factory=dict)


@dataclass
class VerificationResult:
    success: bool
    status: str = "pending"  # pending | completed | failed
    provider_payment_id: str = ""
    provider_reference: str = ""
    payload: dict = field(default_factory=dict)
    failure_reason: str = ""


@dataclass
class RefundResult:
    success: bool
    status: str = "refunded"
    provider_reference: str = ""
    payload: dict = field(default_factory=dict)
    failure_reason: str = ""


class PaymentGateway(ABC):
    """Base contract implemented by every payment provider adapter."""

    code: str = ""
    name: str = ""
    methods: tuple[PaymentMethodOption, ...] = ()

    def __init__(self, config: dict | None = None):
        self.config = config or {}

    def supported_method_codes(self) -> set[str]:
        return {method.code for method in self.methods}

    def required_config_keys(self) -> tuple[str, ...]:
        return ()

    def missing_config_keys(self) -> list[str]:
        return [
            key
            for key in self.required_config_keys()
            if not str(self.config.get(key) or "").strip()
        ]

    def is_configured(self) -> bool:
        return not self.missing_config_keys()

    def require_config(self):
        missing = self.missing_config_keys()
        if missing:
            raise PaymentGatewayError(
                f"{self.name} is not configured (missing: {', '.join(missing)}).",
                status_code=503,
            )

    @abstractmethod
    def initiate(
        self,
        *,
        payment,
        escrow,
        agreement,
        return_url: str,
        cancel_url: str = "",
    ) -> InitiationResult:
        raise NotImplementedError

    @abstractmethod
    def verify(self, *, payment, data: dict) -> VerificationResult:
        raise NotImplementedError

    def refund(self, *, payment, amount=None, reason: str = "") -> RefundResult:
        raise PaymentGatewayError(
            f"Refunds are not supported by {self.name}.",
            status_code=400,
        )
