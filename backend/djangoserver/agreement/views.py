# from rest_framework.views import APIView
# from rest_framework.permissions import IsAuthenticated
# from rest_framework.response import Response
# from .models import Agreement
# from accounts.models import UserProfile 
# from accounts.models import CareRequest  

# class ApplyAgreementView(APIView):
#     permission_classes = [IsAuthenticated]

#     def post(self, request, vacancy_id):
#         return Response({"message": "Applied successfully"})

# class AgreementActionView(APIView):
#     permission_classes = [IsAuthenticated]

#     def post(self, request, agreement_id):
        
#         action = request.data.get("action")  # 'accept' or 'reject'
        
#         return Response({"message": f"Agreement {action}ed"})

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404

from .models import Agreement, AgreementTemplate
from vacancy.models import Vacancy
from caretakers.models import UserProfile
from .serializers import AgreementSerializer


class GenerateAgreementView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        vacancy_id = request.data.get("vacancy_id")
        caretaker_id = request.data.get("caretaker_id")
        template_id = request.data.get("template_id")
        agreed_price = request.data.get("agreed_price")
        start_date = request.data.get("start_date")
        end_date = request.data.get("end_date")
        tasks = request.data.get("tasks")
        timing = request.data.get("timing")

        vacancy = get_object_or_404(Vacancy, id=vacancy_id)
        caretaker = get_object_or_404(UserProfile, caretaker_id=caretaker_id)
        template = get_object_or_404(AgreementTemplate, template_id=template_id)

        # Render final agreement text
        final_text = template.body.format(
            caretaker_name=caretaker.user.name,
            careseeker_name=request.user.name,
            start_date=start_date,
            end_date=end_date,
            amount=agreed_price,
            tasks=tasks,
            timing=timing,
        )

        agreement = Agreement.objects.create(
            vacancy=vacancy,
            caretaker=caretaker,
            careseeker=request.user,
            template=template,
            final_text=final_text,
            agreed_price=agreed_price,
        )

        return Response(AgreementSerializer(agreement).data, status=201)

class AcceptAgreementView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, agreement_id):
        agreement = get_object_or_404(Agreement, agreement_id=agreement_id)

        # Only caretaker can accept
        if agreement.caretaker.user != request.user:
            return Response({"error": "Unauthorized"}, status=403)

        agreement.caretaker_accepted = True
        agreement.agreement_status = "active"
        agreement.save()

        return Response({
            "message": "Agreement accepted",
            "status": agreement.agreement_status
        })
