# users/auth_views.py
"""
Cookie-based authentication views for Next.js App Router integration.
These views set httpOnly cookies instead of returning tokens in the response body.
"""

import logging
from django.contrib.auth import authenticate
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from django.conf import settings
from django.utils.decorators import method_decorator

from .models import User
from .serializers import UserSerializer
from .rate_limiting import rate_limit

logger = logging.getLogger(__name__)


@method_decorator(rate_limit(max_attempts=5, window_minutes=15), name='post')
class CookieTokenObtainPairView(APIView):
    """
    Login view that sets access and refresh tokens as httpOnly cookies.
    Returns user data in the response body (not tokens).
    """
    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')

        if not username or not password:
            return Response(
                {'detail': 'Username and password are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Authenticate user
        user = authenticate(username=username, password=password)

        if user is None:
            return Response(
                {'detail': 'The email/username or password you entered is incorrect. Please check your credentials and try again.'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        if not user.is_active:
            return Response(
                {'detail': 'Your account needs to be verified. Please check your email for the verification link, including your spam folder.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Generate tokens
        refresh = RefreshToken.for_user(user)
        access_token = str(refresh.access_token)
        refresh_token = str(refresh)

        # Serialize user data
        user_serializer = UserSerializer(user)

        # Create response with user data
        response = Response({
            'success': True,
            'user': user_serializer.data
        }, status=status.HTTP_200_OK)

        # Set httpOnly cookies
        # Access token cookie
        response.set_cookie(
            key='access_token',
            value=access_token,
            httponly=True,  # Cannot be accessed by JavaScript
            secure=settings.DEBUG is False,  # Secure in production only
            samesite='Lax',  # CSRF protection
            max_age=settings.SIMPLE_JWT['ACCESS_TOKEN_LIFETIME'].total_seconds(),
            path='/',
            domain=None,  # Let browser handle domain
        )

        # Refresh token cookie
        response.set_cookie(
            key='refresh_token',
            value=refresh_token,
            httponly=True,
            secure=settings.DEBUG is False,  # Secure in production only
            samesite='Lax',
            max_age=settings.SIMPLE_JWT['REFRESH_TOKEN_LIFETIME'].total_seconds(),
            path='/',
            domain=None,  # Let browser handle domain
        )

        logger.info(f"User {user.username} logged in successfully with cookies")
        return response


@method_decorator(rate_limit(max_attempts=10, window_minutes=5), name='post')
class CookieTokenRefreshView(APIView):
    """
    Refresh access token using the refresh token from cookies.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = request.COOKIES.get('refresh_token')

        if not refresh_token:
            return Response(
                {'detail': 'Refresh token not found in cookies.'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        try:
            # Verify and decode the refresh token
            refresh = RefreshToken(refresh_token)
            new_access_token = str(refresh.access_token)

            # Create response
            response = Response({
                'success': True,
                'message': 'Token refreshed successfully'
            }, status=status.HTTP_200_OK)

            # Set new access token cookie
            response.set_cookie(
                key='access_token',
                value=new_access_token,
                httponly=True,
                secure=settings.DEBUG is False,  # Secure in production only
                samesite='Lax',
                max_age=settings.SIMPLE_JWT['ACCESS_TOKEN_LIFETIME'].total_seconds(),
                path='/',
                domain=None,  # Let browser handle domain
            )

            logger.info("Access token refreshed successfully via cookies")
            return response

        except TokenError as e:
            logger.warning(f"Token refresh failed: {e}")
            return Response(
                {'detail': 'Invalid or expired refresh token.'},
                status=status.HTTP_401_UNAUTHORIZED
            )


class CookieLogoutView(APIView):
    """
    Logout view that clears the httpOnly cookies and blacklists the refresh token.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.COOKIES.get('refresh_token')

        # Try to blacklist the refresh token if it exists
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
                logger.info("Refresh token blacklisted successfully")
            except Exception as e:
                logger.warning(f"Failed to blacklist token: {e}")

        # Create response
        response = Response({
            'success': True,
            'message': 'Successfully logged out.'
        }, status=status.HTTP_200_OK)

        # Delete cookies
        response.delete_cookie('access_token', path='/')
        response.delete_cookie('refresh_token', path='/')

        logger.info("User logged out, cookies cleared")
        return response


class CookieMeView(APIView):
    """
    Returns the current user's data based on the access token in cookies.
    This is used by Next.js Server Components to get the session.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)
