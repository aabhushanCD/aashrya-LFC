# from django.urls import path
# from .views import CaretakerSearchView, UpdateLocationView

# urlpatterns = [
#     # Search caretakers by location
#     path('caretakers/', CaretakerSearchView.as_view(), name='caretaker-search'),

#     # Update user's own location
#     path('location/', UpdateLocationView.as_view(), name='update-location'),
# ]

# search/urls.py
from django.urls import path
from .views import CaretakerSearchView
from .views import CaretakerSearchView

urlpatterns = [
    path('caretakers/', CaretakerSearchView.as_view(), name='caretaker-search'),
]


