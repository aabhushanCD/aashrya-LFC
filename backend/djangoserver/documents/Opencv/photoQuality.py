import cv2
import numpy as np
from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import csrf_exempt

def is_image_blurry(image, threshold=500):
    """
    Checks whether the image is blurry.

    cv2.cvtColor(image, cv2.COLOR_BGR2GRAY):
        → converts color image to grayscale

    cv2.Laplacian(gray, cv2.CV_64F):
        → applies Laplacian operator to detect edges

    .var():
        → variance of edges (low value = blurry image)

    threshold:
        → minimum acceptable sharpness
    """
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    laplacian_variance = cv2.Laplacian(gray, cv2.CV_64F).var()
    return laplacian_variance >= threshold


def is_brightness_ok(image, min_val=80, max_val=200):
     gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
     brightness = gray.mean()    #gray.mean() : average brightness of the image
     return min_val <= brightness <= max_val 


def has_good_contrast(image, threshold=30):
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)  
    contrast = gray.std()             #gray.std(): standard deviation of pixel values, higher value means better contrast
    return contrast >= threshold


def read_uploaded_image(uploaded_file):
    """
    uploaded_file.read():
        → reads file as raw bytes

    np.frombuffer(..., np.uint8):
        → converts raw bytes into a NumPy array

    cv2.imdecode(..., cv2.IMREAD_COLOR):
        → decodes image bytes into BGR image
    """
    file_bytes = np.frombuffer(uploaded_file.read(), np.uint8)
    image = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)
    return image


# Main function that checks overall document quality.
def is_uploaded_document_good(uploaded_file):
    image = read_uploaded_image(uploaded_file)

    if image is None:
        return False

    return (
        is_image_blurry(image) and
        is_brightness_ok(image) and
        has_good_contrast(image)
    )


"""CSRF (Cross-Site Request Forgery) token is a secret value used by Django
   to ensure that a request comes from the legitimate frontend, not a malicious site."""
@csrf_exempt   # Disables CSRF protection for this view
def upload_photo(request):
    if request.method == "POST":
        uploaded_file = request.FILES.get("photo")

        if not uploaded_file:
            return JsonResponse({"error": "No photo uploaded"}, status=400)

        if is_uploaded_document_good(uploaded_file):
            return JsonResponse({"result": "Photo quality is GOOD"})
        else:
            return JsonResponse({"result": "Photo quality is POOR"})

