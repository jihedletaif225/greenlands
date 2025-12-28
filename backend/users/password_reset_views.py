# users/password_reset_views.py
"""
Password reset functionality for the authentication system.
"""

import logging
from django.conf import settings
from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.contrib.auth.tokens import default_token_generator
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from rest_framework import serializers

from .models import User
from .serializers import PasswordResetRequestSerializer, PasswordResetConfirmSerializer
from django.utils.decorators import method_decorator
from .rate_limiting import rate_limit, email_rate_limit

logger = logging.getLogger(__name__)


class PasswordResetRequestSerializer(serializers.Serializer):
    """Serializer for password reset request."""
    email = serializers.EmailField(required=True)


class PasswordResetConfirmSerializer(serializers.Serializer):
    """Serializer for password reset confirmation."""
    new_password = serializers.CharField(min_length=8, required=True)
    confirm_password = serializers.CharField(min_length=8, required=True)

    def validate(self, data):
        if data['new_password'] != data['confirm_password']:
            raise serializers.ValidationError("Passwords don't match")
        return data


def send_password_reset_email(user):
    """
    Send password reset email with secure token.
    """
    token = default_token_generator.make_token(user)
    uid = urlsafe_base64_encode(force_bytes(user.pk))

    frontend_base_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:3000')
    reset_url = f"{frontend_base_url}/reset-password/{uid}/{token}/"

    subject = 'Reset Your Password'
    context = {
        'user': user,
        'username': user.username,
        'reset_url': reset_url,
    }

    try:
        html_message = render_to_string('emails/password_reset.html', context)
        plain_message = render_to_string('emails/password_reset.txt', context)

        send_mail(
            subject=subject,
            message=plain_message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            html_message=html_message,
            fail_silently=False
        )
        logger.info(f"Password reset email sent to {user.email}")
    except Exception as e:
        logger.error(f"Failed to send password reset email to {user.email}: {e}")
        raise


@method_decorator(email_rate_limit(max_emails=3, window_hours=1), name='post')
class PasswordResetRequestView(APIView):
    """
    Request password reset - sends email with reset link.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        if serializer.is_valid():
            email = serializer.validated_data['email']
            
            try:
                user = User.objects.get(email=email, is_active=True)
                send_password_reset_email(user)
            except User.DoesNotExist:
                # Don't reveal if email exists for security
                pass
            
            # Always return success message
            return Response({
                "message": "If an account with this email exists, a password reset link has been sent."
            }, status=status.HTTP_200_OK)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@method_decorator(rate_limit(max_attempts=5, window_minutes=15), name='post')
class PasswordResetConfirmView(APIView):
    """
    Confirm password reset with token and set new password.
    """
    permission_classes = [AllowAny]

    def post(self, request, uidb64, token):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        try:
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid, is_active=True)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            user = None

        if user is not None and default_token_generator.check_token(user, token):
            # Set new password
            new_password = serializer.validated_data['new_password']
            user.set_password(new_password)
            user.save(update_fields=['password'])
            
            logger.info(f"Password reset successful for {user.email}")
            return Response({
                "message": "Password has been reset successfully. You can now log in with your new password."
            }, status=status.HTTP_200_OK)
        else:
            logger.warning(f"Invalid password reset attempt: uid={uidb64}")
            return Response({
                "message": "Invalid reset link or token expired."
            }, status=status.HTTP_400_BAD_REQUEST)