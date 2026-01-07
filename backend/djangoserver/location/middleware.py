from .models import Location

class UserLocationMiddleware:
    """
    Middleware to attach the logged-in user's location to every request.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.user_location = None
        if request.user.is_authenticated:
            #picks the first location for now
            request.user_location = request.user.locations.first()
        response = self.get_response(request)
        return response
