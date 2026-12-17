# Real-time updates (Server-Sent Events)

The backend exposes lightweight Server-Sent Events (SSE) endpoints for near-real-time UI updates without adding a WebSocket infrastructure dependency.

## Endpoints

- `GET /api/notifications/stream/` (authenticated)
  - Emits `event: unread` with `{"count": n}` whenever the user's unread notification count changes.
  - Notifications bell subscribes with `EventSource` and updates the React Query cache; polling remains as a 60s fallback.
- `GET /api/messages/agreement/<agreement_id>/stream/` (agreement participants only)
  - Emits `event: update` with `{"count": n, "last_message_id": "..."}` when the thread changes.
  - Agreement chat subscribes with `EventSource` and invalidates the thread query; 30s polling remains as a fallback.

## Mechanics and configuration

- Streams send an initial event, then poll every `SSE_POLL_INTERVAL_SECONDS` (default 5s), sending `: heartbeat` comments to keep connections alive, and close after `SSE_MAX_DURATION_SECONDS` (default 55s). Browsers automatically reconnect.
- Headers include `Cache-Control: no-cache` and `X-Accel-Buffering: no` so nginx does not buffer streams.
- EventSource relies on the HttpOnly `access_token` cookie; requests use `withCredentials: true`. Existing HTTP polling remains as a fallback.
- When deploying behind sync WSGI workers, long-lived SSE connections occupy a worker; consider async workers (gunicorn `--worker-class gthread`/uvicorn) or increasing worker count for high concurrency.
