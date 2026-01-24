from django.urls import path
from .views.user_views import UploadDocumentView, DeleteDocumentView, ReuploadDocumentView
from .views.admin_views import AdminPendingDocumentsView, AdminVerifyDocumentView
urlpatterns = [
    path('upload/', UploadDocumentView.as_view(), name='upload-document'),
    path("reupload/", ReuploadDocumentView.as_view(), name="reupload-document"),
    #path('delete/', DeleteDocumentView.as_view(), name='delete-document'),
    path('delete/<uuid:document_id>/', DeleteDocumentView.as_view(), name='delete-document'),
    path("admin/documents/pending/", AdminPendingDocumentsView.as_view()),
    path("admin/documents/<str:document_id>/verify/", AdminVerifyDocumentView.as_view()),
]

