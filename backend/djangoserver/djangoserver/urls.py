from django.contrib import admin
from django.urls import path, include
from rest_framework.decorators import api_view
from rest_framework.response import Response

@api_view(['GET'])
def aabhu(request):
    details = {
       "name":"Aabhush"
    }
    return Response(details)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/aabhu/', aabhu),
    path("api/location/", include("location.urls")),

]
