# Payment Gateways

Payments use a pluggable adapter architecture under `backend/djangoserver/payments/gateways/`.

## Supported providers

| Provider | Code | Methods | Redirect flow |
|---|---|---|---|
| Sandbox (local test mode) | `sandbox` | `sandbox` | Backend `/api/payments/sandbox/checkout/<payment_id>/` page, no external network |
| Khalti | `khalti` | `khalti_wallet`, `ebanking` | Redirect URL from ePayment initiate API |
| eSewa | `esewa` | `esewa_wallet` | Signed form POST (`form_url` + `form_fields`) |
| Stripe | `stripe` | `card` | Redirect URL to Stripe Checkout |

Providers can be enabled/disabled independently and new providers can be added without changing payment models or API views.

## Architecture

- `payments/gateways/base.py` — `PaymentGateway` contract, result dataclasses, and `PaymentGatewayError`.
- `payments/gateways/registry.py` — maps provider codes to adapter classes; reads `settings.PAYMENT_GATEWAYS`.
- `payments/gateways/{khalti,esewa,stripe}.py` — provider-specific adapters.
- `payments/services.py` — provider-agnostic escrow and payment state transitions (`initiate_payment`, `verify_payment`, `release_payment`, `refund_payment`).
- `payments/views.py` / `payments/urls.py` — REST endpoints.

Each adapter implements:

- `initiate(payment, escrow, agreement, return_url, cancel_url)` -> redirect URL or form POST details.
- `verify(payment, data)` -> normalized `completed` / `pending` / `failed` result plus provider references.
- `refund(payment, amount, reason)` -> optional; raises unsupported when the provider has no API refund flow.

## Adding a provider

1. Create an adapter in `payments/gateways/<code>.py` subclassing `PaymentGateway`.
2. Define `code`, `name`, `methods`, and `required_config_keys()`.
3. Implement `initiate`, `verify`, and optionally `refund`.
4. Register the class in `GATEWAY_CLASSES` in `payments/gateways/registry.py`.
5. Add its config entry to `PAYMENT_GATEWAYS` in `djangoserver/settings.py` and document env vars in `.env.example`.
6. Add adapter/API tests under `payments/tests.py` mocking provider HTTP calls.

## Configuration

Environment variables (see `backend/djangoserver/.env.example`):

- `SANDBOX_PAYMENT_ENABLED` (defaults to `DEBUG`), `SANDBOX_BACKEND_BASE_URL` (default `http://localhost:8000`)
- `KHALTI_ENABLED`, `KHALTI_SECRET_KEY`, `KHALTI_BASE_URL`
- `ESEWA_ENABLED`, `ESEWA_PRODUCT_CODE`, `ESEWA_SECRET_KEY`, `ESEWA_FORM_URL`, `ESEWA_STATUS_URL`
  - Note: eSewa's test host `rc-epay.esewa.com.np` is sometimes unreachable; use the Sandbox gateway for local testing when it is unavailable.
- `STRIPE_ENABLED`, `STRIPE_SECRET_KEY`, `STRIPE_CURRENCY`, `STRIPE_API_BASE`
- `PAYMENT_PLATFORM_FEE_PERCENT` (default `0`)

`GET /api/payments/gateways/` returns only enabled providers with their methods and whether required credentials are configured. Unconfigured providers are shown in the UI as disabled.

## API endpoints

- `GET /api/payments/gateways/` — list enabled providers and methods.
- `POST /api/payments/initiate/` — start a payment for an active agreement (`agreement_id`, `gateway`, `method`, `return_url`, `cancel_url`).
- `GET /api/payments/agreement/<agreement_id>/` — escrow + payment history for participants.
- `GET /api/payments/<payment_id>/` — payment detail for participants/admin.
- `POST /api/payments/<payment_id>/verify/` — verify with provider and update payment/escrow state.
- `POST /api/payments/<payment_id>/release/` — careseeker/admin releases completed escrow.
- `POST /api/payments/<payment_id>/refund/` — admin refunds completed, unreleased payment.

The frontend redirects provider callbacks to `/payments/result/:paymentId`, which calls the verify endpoint with the callback query parameters.

## Escrow-gated work flow

1. Careseeker accepts an application → agreement is `pending`.
2. Caretaker accepts the agreement → agreement becomes `awaiting_payment`; a pending escrow is created.
3. Careseeker funds escrow through `/api/payments/initiate/` + verification.
4. On verified payment → payment `completed`, escrow `held`, agreement `active`; caretaker is notified they can start work.
5. Caretaker requests completion (`active` → `completion_requested`), careseeker confirms (`completed`).
6. Careseeker or admin releases escrow manually after completion (`held` → `released`).
7. Admin can refund completed held/disputed payments; admin actions are written to `AdminActionLog`.

Additional rules:
- Payment initiation is only allowed while the agreement is `awaiting_payment`.
- Terminating before funding marks the pending escrow `cancelled`.
- Opening a dispute on a funded agreement marks escrow `disputed`; once all active disputes are resolved/withdrawn, escrow returns to `held`.
- Legacy unfunded `active` agreements are backfilled to `awaiting_payment` by migration `payments.0004_backfill_escrow_gating` (also available as `manage.py backfill_escrow_gating`).

## Admin monitoring

- `GET /api/payments/admin/overview/` (admin only) returns summary totals and escrow rows with payment attempts, supporting `escrow_status`, `agreement_status`, `gateway`, and `search` filters.
- Frontend admin page: `/admin/payments` ("Payments & escrow" in admin navigation) with summary cards, filters, attempt history, and release/refund actions.

## Earnings and payout workflow

- `GET /api/payments/earnings/` (caretaker only) returns available balance, released total, held escrow total, pending/paid payout totals, released/held payments, and payout history.
- `POST /api/payments/payouts/` lets a caretaker request a payout (`amount`, `method` = `esewa|khalti|bank_transfer`, `account_name`, `account_number`); requests are validated against available balance and notify admins.
- `GET /api/payments/admin/payouts/` (admin only) lists payout requests with summary totals and filters (`status`, `method`, `search`).
- `PATCH /api/payments/admin/payouts/<payout_id>/` transitions a payout to `processing`, `paid`, or `rejected`; paid/rejected actions are written to `AdminActionLog` and notify the caretaker.
- Frontend: `/caretaker/earnings` for caretakers and `/admin/payouts` for admins.
