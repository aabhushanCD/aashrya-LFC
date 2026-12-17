import json
import time

from django.conf import settings
from django.http import StreamingHttpResponse
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from notifications.models import Notification
from notifications.serializers import NotificationSerializer


class NotificationListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = Notification.objects.filter(user=request.user)
        if request.query_params.get("unread") in {"1", "true", "yes"}:
            queryset = queryset.filter(is_read=False)
        return Response(
            NotificationSerializer(queryset, many=True).data,
            status=status.HTTP_200_OK,
        )


class NotificationUnreadCountView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        count = Notification.objects.filter(
            user=request.user,
            is_read=False,
        ).count()
        return Response({"count": count}, status=status.HTTP_200_OK)


class NotificationMarkReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, notification_id):
        notification = get_object_or_404(
            Notification,
            notification_id=notification_id,
            user=request.user,
        )
        if not notification.is_read:
            notification.is_read = True
            notification.save(update_fields=["is_read"])
        return Response(
            NotificationSerializer(notification).data,
            status=status.HTTP_200_OK,
        )


class NotificationMarkAllReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        updated = Notification.objects.filter(
            user=request.user,
            is_read=False,
        ).update(is_read=True)
        return Response({"updated": updated}, status=status.HTTP_200_OK)


def sse_event(event_name: str, data: dict) -> str:
    return f"event: {event_name}\ndata: {json.dumps(data)}\n\n"


class NotificationStreamView(APIView):
    """Server-Sent Events stream of the user's unread notification count."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        max_seconds = float(getattr(settings, "SSE_MAX_DURATION_SECONDS", 55))
        interval = float(getattr(settings, "SSE_POLL_INTERVAL_SECONDS", 5))

        def event_stream():
            last_count = None
            started = time.monotonic()
            while True:
                count = Notification.objects.filter(
                    user=user,
                    is_read=False,
                ).count()
                if count != last_count:
                    last_count = count
                    yield sse_event("unread", {"count": count})
                if time.monotonic() - started >= max_seconds:
                    break
                yield ": heartbeat\n\n"
                time.sleep(interval)

        response = StreamingHttpResponse(
            event_stream(),
            content_type="text/event-stream",
        )
        response["Cache-Control"] = "no-cache"
        response["X-Accel-Buffering"] = "no"
        return response
