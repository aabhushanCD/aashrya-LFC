# from django.urls import path
# from .views import SetLocationView, NearbyCaretakersView

# urlpatterns = [
#     path("set/", SetLocationView.as_view(), name="set-location"),
#     path("nearby-caretakers/", NearbyCaretakersView.as_view(), name="nearby-caretakers"),
# ]

from django.urls import path
from .views import UpdateLocationView

urlpatterns = [
    path('set/', UpdateLocationView.as_view()),
]
