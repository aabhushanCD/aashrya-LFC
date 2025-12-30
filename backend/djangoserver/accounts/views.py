from django.shortcuts import render
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
import json

@csrf_exempt  # Remove this in production, use proper CSRF handling
def signup(request):
    if request.method == 'POST':
        # For JSON data
        try:
            data = json.loads(request.body)
            name = data.get('fullName')
            phone = data.get('phone')
            email = data.get('email')
            role = data.get('role')
        except json.JSONDecodeError:
            # For form data
            name = request.POST.get('fullName')
            phone = request.POST.get('phone')
            email = request.POST.get('email')
            role = request.POST.get('role')
        
        # Python syntax for checking if values are missing
        if not name or not phone:
            return JsonResponse({
                'error': 'Name and phone are required'
            }, status=400)
        
        # Add your signup logic here (save to database, etc.)
        
        return JsonResponse({
            'message': 'Signup successful',
            'data': {
                'name': name,
                'phone': phone,
                'email': email,
                'role': role
            }
        }, status=201)
    
    return JsonResponse({
        'error': 'Only POST method is allowed'
    }, status=405)