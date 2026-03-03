
# users/views.py
import logging
from django.conf import settings
from django.core.mail import send_mail
from django.template.loader import render_to_string, TemplateDoesNotExist
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.contrib.auth.tokens import default_token_generator
from django.utils.decorators import method_decorator
from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView # Keep base view import
from rest_framework.generics import RetrieveUpdateAPIView

from products.models import Product # Assuming you have a Product model
from orders.models import Order     # Assuming you have an Order model
import logging

logger = logging.getLogger(__name__)


# Your project's models and serializers
from .models import User, Profile, Address # Remove VerificationCode import
from .serializers import (
    RegisterSerializer,
    UserSerializer,
    ProfileSerializer,
    AddressSerializer,
    ResendVerificationSerializer,
    CustomTokenObtainPairSerializer
)
from .permissions import IsRole

logger = logging.getLogger(__name__)


# users/views.py
import logging
from django.conf import settings
# ... other imports ...
from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated, AllowAny
# ... other imports ...

# Import models needed for stats
from .models import User, Profile, Address
try:
    from products.models import Product
except ImportError:
    Product = None # Handle optional import
try:
    from orders.models import Order
except ImportError:
    Order = None # Handle optional import

# Import serializers
from .serializers import (
    RegisterSerializer,
    UserSerializer,
    ProfileSerializer,
    AddressSerializer,
    ResendVerificationSerializer,
    CustomTokenObtainPairSerializer
)
# Import the modified permission CLASS
from .permissions import IsRole
from .rate_limiting import rate_limit, email_rate_limit

logger = logging.getLogger(__name__)


# --- Helper Function for Sending Verification Email ---

def send_verification_email(user):
    """
    Generates a verification token/UID and sends an email with the verification link.

    Args:
        user (User): The user instance to send the email to.

    Raises:
        Exception: Re-raises exceptions from template rendering or email sending
                   to allow the calling view to handle the failure.
    """
    # Generate token and UID using Django's default generator
    token = default_token_generator.make_token(user)
    uid = urlsafe_base64_encode(force_bytes(user.pk))

    # Construct the verification URL pointing to the frontend
    # Reads FRONTEND_URL from settings, falls back to localhost:3000
    frontend_base_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:3000')
    # Ensure the path matches your frontend route (e.g., /verify-email/:uid/:token/)
    verification_url = f"{frontend_base_url}/verify-email/{uid}/{token}/"

    subject = 'Activate Your Account'
    context = {
        'user': user, # Pass the whole user object if needed in template
        'username': user.username, # Or just specific fields
        'verification_url': verification_url,
    }

    logger.info(f"Preparing verification email for {user.email}. Context: {context}")

    try:
        # Render both HTML and plain text versions from templates
        html_message = render_to_string('emails/verify_account.html', context)
        plain_message = render_to_string('emails/verify_account.txt', context)

        send_mail(
            subject=subject,
            message=plain_message, # Plain text content
            from_email=settings.DEFAULT_FROM_EMAIL, # Sender email from settings
            recipient_list=[user.email], # List of recipients
            html_message=html_message, # HTML content
            fail_silently=False # Raise errors if sending fails
        )
        logger.info(f"Verification link email sent successfully to {user.email}")

    except TemplateDoesNotExist as e:
        logger.error(f"Verification email template not found for {user.email}: {e}")
        raise # Re-raise to notify the calling view
    except Exception as e:
        # Catch other potential errors (e.g., SMTP connection, SendGrid API errors)
        logger.error(f"Error sending verification link email for {user.email}: {e}")
        raise # Re-raise to notify the calling view


# --- Registration View ---

@method_decorator(rate_limit(max_attempts=10, window_minutes=60), name='post')
class RegisterView(generics.CreateAPIView):
    """
    Handles user registration. Creates an inactive user and triggers
    sending the verification email link.
    """
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny] # Anyone can register

    def perform_create(self, serializer):
        """
        Overrides the default create behavior to:
        1. Save the user instance (serializer sets is_active=False).
        2. Create an associated Profile.
        3. Trigger the verification email sending process.
        """
        # User is created with is_active=False by the serializer logic
        user = serializer.save()
        # Create profile automatically on registration
        Profile.objects.create(user=user)
        logger.info(f"User {user.username} created successfully (inactive).")

        try:
            # Send the verification email with the link
            send_verification_email(user)
        except Exception:
            # Log the failure, but don't prevent user creation.
            # Error is already logged in send_verification_email.
            # The user can use the "resend verification" feature later.
            logger.warning(f"Initial verification email failed to send for {user.username}. User can resend.")
        # Note: The response (201 Created) is handled by CreateAPIView automatically


# --- Account Verification View ---

class VerifyAccountView(APIView):
    """
    Handles account activation by verifying the UID and token from the URL.
    Expects a POST request triggered by the frontend after extracting params from the URL.
    """
    permission_classes = [AllowAny]

    def post(self, request, uidb64, token, *args, **kwargs):
        """
        Verifies the token and activates the user account.
        """
        logger.info(f"Account verification attempt received: uid={uidb64}, token={token}")
        try:
            # Decode the UID and find the corresponding user
            uid = force_str(urlsafe_base64_decode(uidb64))
            user = User.objects.get(pk=uid)
            logger.info(f"User found for verification: {user.email}")
        except (TypeError, ValueError, OverflowError, User.DoesNotExist) as e:
            logger.warning(f"Verification failed: Invalid UID or user not found. UID: {uidb64}, Error: {e}")
            user = None # Set user to None if lookup fails

        # Check if the user exists and the token is valid for that user
        if user is not None and default_token_generator.check_token(user, token):
            if user.is_active:
                logger.info(f"Account already active for {user.email}")
                # Consider if a different status code or message is better here
                return Response({"message": "Account already activated."}, status=status.HTTP_200_OK)
            else:
                # Activate the user
                user.is_active = True
                user.save(update_fields=['is_active']) # Update only is_active field
                logger.info(f"Account activated successfully for {user.email}")
                return Response({"message": "Account activated successfully. You can now log in."}, status=status.HTTP_200_OK)
        else:
            # Log failure if user is None or token is invalid/expired
            logger.warning(f"Verification failed: Invalid token or user not found. UID: {uidb64}")
            return Response({"message": "Invalid verification link or token expired."}, status=status.HTTP_400_BAD_REQUEST)


# --- Resend Verification View ---

@method_decorator(email_rate_limit(max_emails=3, window_hours=1), name='post')
class ResendVerificationView(APIView):
    """
    Allows inactive users to request a new verification email link.
    """
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        """
        Resends verification email for the provided email address.
        """
        serializer = ResendVerificationSerializer(data=request.data)
        if serializer.is_valid():
            email = serializer.validated_data['email']
            try:
                user = User.objects.get(email=email)
                if user.is_active:
                    return Response({"message": "Account is already active."}, status=status.HTTP_200_OK)
                
                # Resend verification email
                send_verification_email(user)
                return Response({"message": "Verification email sent successfully."}, status=status.HTTP_200_OK)
            except User.DoesNotExist:
                # Don't reveal if email exists or not for security
                return Response({"message": "If an account with this email exists, a verification link has been sent."}, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# --- Custom Token Obtain Pair View ---

class CustomTokenObtainPairView(TokenObtainPairView):
    """
    Uses the custom serializer to add user details to the token response
    and prevent inactive users from logging in.
    """
    serializer_class = CustomTokenObtainPairSerializer


# --- Profile View ---

class ProfileView(RetrieveUpdateAPIView):
    """ Handles retrieving and updating the user's profile. """
    serializer_class = ProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        # get_or_create ensures a profile exists for the logged-in user
        profile, created = Profile.objects.get_or_create(user=self.request.user)
        return profile


# --- Dashboard View ---

class DashboardView(APIView):
    """ Placeholder for a general user dashboard. """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({"message": "Dashboard endpoint"}, status=status.HTTP_200_OK)


# --- Logout View ---

class LogoutView(APIView):
    """ Handles user logout by blacklisting the refresh token. """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get("refresh_token")
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()
            return Response({"message": "Successfully logged out."}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"message": "Error during logout."}, status=status.HTTP_400_BAD_REQUEST)


# --- Me View ---

class MeView(APIView):
    """ Returns details for the currently authenticated user. """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)


# --- Address View ---

class AddressView(APIView):
    """ Handles user addresses CRUD operations. """
    permission_classes = [IsAuthenticated]

    def get(self, request, user_id):
        """ Get all addresses for a user. """
        if request.user.id != user_id:
            return Response({"detail": "You can only view your own addresses."}, status=status.HTTP_403_FORBIDDEN)
        
        addresses = Address.objects.filter(user=request.user)
        serializer = AddressSerializer(addresses, many=True)
        return Response(serializer.data)

    def post(self, request, user_id):
        """ Create a new address for a user. """
        if request.user.id != user_id:
            return Response({"detail": "You can only create addresses for yourself."}, status=status.HTTP_403_FORBIDDEN)
        
        serializer = AddressSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def put(self, request, user_id, address_id):
        """ Update an existing address. """
        if request.user.id != user_id:
            return Response({"detail": "You can only update your own addresses."}, status=status.HTTP_403_FORBIDDEN)
        
        try:
            address = Address.objects.get(id=address_id, user=request.user)
        except Address.DoesNotExist:
            return Response({"detail": "Address not found."}, status=status.HTTP_404_NOT_FOUND)
        
        serializer = AddressSerializer(address, data=request.data, context={'request': request})
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, user_id, address_id):
        """ Delete an address. """
        if request.user.id != user_id:
            return Response({"detail": "You can only delete your own addresses."}, status=status.HTTP_403_FORBIDDEN)
        
        try:
            address = Address.objects.get(id=address_id, user=request.user)
            address.delete()
            return Response({"detail": "Address deleted successfully."}, status=status.HTTP_204_NO_CONTENT)
        except Address.DoesNotExist:
            return Response({"detail": "Address not found."}, status=status.HTTP_404_NOT_FOUND)


# --- Admin Dashboard View ---

class AdminDashboardView(APIView):
    """
    Provides statistics for the admin dashboard.
    Requires ADMIN role.
    """
    # Define the required role for the IsRole permission class to check
    # Use the actual value from your User.Role choices
    required_role = User.Role.ADMIN  # Or required_role = 'ADMIN' if comparing strings

    # List the permission CLASSES (IsRole is now the class, not an instance)
    permission_classes = [IsAuthenticated, IsRole] # <-- CORRECTED

    def get(self, request):
        print("DEBUG: AdminDashboardView.get started")
        try:
            # Get basic stats
            print("DEBUG: Counting users...")
            total_users = User.objects.count()
            print(f"DEBUG: Found {total_users} users")
            
            print("DEBUG: Counting products...")
            total_products = Product.objects.count() if Product else 0
            print(f"DEBUG: Found {total_products} products")
            
            print("DEBUG: Counting orders...")
            total_orders = Order.objects.count() if Order else 0
            print(f"DEBUG: Found {total_orders} orders")
            
            # Get recent activity (last 7 days)
            from django.utils import timezone
            from datetime import timedelta
            
            seven_days_ago = timezone.now() - timedelta(days=7)
            recent_users = User.objects.filter(date_joined__gte=seven_days_ago).count()
            recent_orders = Order.objects.filter(created_at__gte=seven_days_ago).count() if Order else 0
            
            stats = {
                'total_users': total_users,
                'total_products': total_products,
                'total_orders': total_orders,
                'recent_users': recent_users,
                'recent_orders': recent_orders,
            }
            print("DEBUG: AdminDashboardView.get finished successfully")
            return Response(stats)
        except Exception as e:
            logger.error(f"Error in admin dashboard: {e}")
            print(f"DEBUG: AdminDashboardView.get error: {e}")
            return Response({"error": "Failed to load dashboard stats"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# --- User Update View ---

class UserUpdateView(generics.UpdateAPIView):
    """
    Allows updating user information, including role and affiliate code assignment.
    Requires authentication.
    """
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]  # Ensure only authenticated users can update

    def get_object(self):
        """
        Override to ensure users can only update their own profile
        or admins can update any user.
        """
        obj = super().get_object()
        # Allow users to update their own profile or admins to update any user
        if self.request.user.role == User.Role.ADMIN or obj == self.request.user:
            return obj
        raise permissions.PermissionDenied("You can only update your own profile.")

    def update(self, request, *args, **kwargs):
        """
        Override to handle affiliate code generation and role updates.
        """
        user = self.get_object()
        serializer = self.get_serializer(user, data=request.data, partial=True)
        
        if serializer.is_valid():
            # Handle affiliate code generation if needed
            if not user.affiliate_code and user.role == User.Role.CUSTOMER:
                user.affiliate_code = uuid.uuid4().hex[:10].upper()
            
            serializer.save()
            return Response(serializer.data)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)