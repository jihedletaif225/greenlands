# users/middleware.py
"""
Middleware to extract JWT tokens from httpOnly cookies and add them to the
Authorization header for Django REST Framework authentication.
"""

import logging

logger = logging.getLogger(__name__)


class JWTAuthCookieMiddleware:
    """
    Middleware that extracts the access_token from cookies and adds it to
    the Authorization header so that DRF's JWT authentication can process it.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # logger.debug(f"Auth request to {request.path}")
        # logger.debug(f"All cookies: {dict(request.COOKIES)}")
        
        # Extract access token from cookies
        access_token = request.COOKIES.get('access_token')

        # If token exists and Authorization header is not already set
        if access_token and not request.META.get('HTTP_AUTHORIZATION'):
            # Add the token to the Authorization header in the format DRF expects
            request.META['HTTP_AUTHORIZATION'] = f'Bearer {access_token}'
            print(f"DEBUG: JWT token extracted for {request.path}")
        elif request.path.startswith('/api/v1/auth/'):
            print(f"DEBUG: No access_token found for {request.path}")

        print(f"DEBUG: Middleware passing request to next layer: {request.path}")

        response = self.get_response(request)
        return response
