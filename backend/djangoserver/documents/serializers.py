from rest_framework import serializers
from ..accounts.models import Document

class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = [
            'document_id',
            'document_type',
            'file_path',
            'status',
            'uploaded_at'
        ]
        read_only_fields = ['document_id', 'status', 'uploaded_at']
