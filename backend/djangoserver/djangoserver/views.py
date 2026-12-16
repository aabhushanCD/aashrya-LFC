from django.db import connection
from django.http import HttpResponse, JsonResponse


def home(request):
    return HttpResponse("Welcome to the Caretaking API!")


def healthz(request):
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
    except Exception:
        return JsonResponse({"status": "error", "database": "unavailable"}, status=503)
    return JsonResponse({"status": "ok", "database": "ok"}, status=200)
