# search/urls.py
from django.urls import path
from .views import CaretakerSearchView
from .views import CaretakerSearchView

urlpatterns = [
    path('caretakers/', CaretakerSearchView.as_view(), name='caretaker-search'),
]


