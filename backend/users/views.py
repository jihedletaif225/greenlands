
# users/views.py
import logging
from django.conf import settings
from django.core.mail import send_mail
from django.template.loader import render_to_string, TemplateDoesNotExist
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.contrib.auth.tokens import default_token_generator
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
from .models import User, Profile # Remove VerificationCode import
from .serializers import (
    RegisterSerializer,
    UserSerializer,
    ProfileSerializer,
    # Remove VerifyAccountSerializer, ResendVerificationSerializer imports
    CustomTokenObtainPairSerializer # Keep your custom token serializer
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
from .models import User, Profile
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
    CustomTokenObtainPairSerializer
)
# Import the modified permission CLASS
from .permissions import IsRole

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
            logger.warning(f"Verification failed: Invalid token or user for uid={uidb64}. Token: {token}")
            return Response({"error": "Verification link is invalid or has expired."}, status=status.HTTP_400_BAD_REQUEST)


# --- Resend Verification Email View ---

class ResendVerificationView(APIView):
    """
    Allows inactive users to request a new verification email link.
    """
    permission_classes = [AllowAny]
    # No specific serializer needed, just expects 'email' in POST data

    def post(self, request, *args, **kwargs):
        """
        Sends a new verification link to the provided email if the user exists and is inactive.
        """
        email = request.data.get('email')
        if not email:
            return Response({"error": "Email address is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            # Important: Don't reveal if the email exists or not.
            # Return a generic success message to prevent user enumeration attacks.
            logger.warning(f"Resend verification requested for non-existent or incorrect email: {email}")
            return Response({"message": "If an account with this email exists and requires verification, a new link has been sent."}, status=status.HTTP_200_OK)

        if user.is_active:
            logger.info(f"Resend verification requested for already active user: {email}")
            return Response({"message": "This account is already active."}, status=status.HTTP_400_BAD_REQUEST)

        # User exists and is inactive, try sending a new email
        try:
            send_verification_email(user)
            return Response({"message": "A new verification link has been sent to your email address."}, status=status.HTTP_200_OK)
        except Exception:
            # Log the failure, but return a generic server error.
            # Error is already logged in send_verification_email.
            logger.error(f"Failed to resend verification email for {user.email}")
            return Response({"error": "An error occurred while attempting to resend the verification link. Please try again later."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# --- Custom Token View (Login) ---

class CustomTokenObtainPairView(TokenObtainPairView):
    """
    Uses the custom serializer to add user details to the token response
    and prevent inactive users from logging in.
    """
    serializer_class = CustomTokenObtainPairSerializer


# --- Other Existing Views (Profile, Dashboards, Logout, Me) ---
# Keep these as they were, assuming they are correct for their purpose.

class ProfileView(RetrieveUpdateAPIView):
    """ Handles retrieving and updating the user's profile. """
    serializer_class = ProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        # get_or_create ensures a profile exists for the logged-in user
        profile, created = Profile.objects.get_or_create(user=self.request.user)
        if created:
            logger.info(f"Profile created for user {self.request.user.username}")
        return profile

class DashboardView(APIView):
    """ Placeholder for a general user dashboard. """
    permission_classes = [IsAuthenticated]
    def get(self, request):
        role = request.user.role
        username = request.user.username
        return Response({
            "role": role,
            "message": f"{role.capitalize()} {username} dashboard."
        })



class LogoutView(APIView):
    """ Handles user logout by blacklisting the refresh token. """
    permission_classes = [IsAuthenticated]
    def post(self, request):
        try:
            refresh_token = request.data["refresh"]
            token = RefreshToken(refresh_token)
            token.blacklist()
            logger.info(f"User {request.user.username} logged out successfully.")
            return Response({"message": "Successfully logged out."}, status=status.HTTP_205_RESET_CONTENT)
        except KeyError:
             return Response({"error": "Refresh token not provided."}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.error(f"Error during logout for user {request.user.username}: {e}")
            # Avoid leaking specific token errors
            return Response({"error": "Invalid refresh token or server error during logout."}, status=status.HTTP_400_BAD_REQUEST)

class MeView(APIView):
    """ Returns details for the currently authenticated user. """
    permission_classes = [IsAuthenticated]
    def get(self, request):
        user = request.user

        # Assign affiliate code if customer and doesn't have one
        if user.role == User.Role.CUSTOMER and not getattr(user, 'affiliate_code', None):
            user.affiliate_code = uuid.uuid4().hex[:10].upper() # Generate code
            user.save(update_fields=['affiliate_code'])
            logger.info(f"Assigned affiliate code to customer: {user.username}")

        serializer = UserSerializer(user)
        return Response(serializer.data)


# --- AdminDashboardView (MODIFIED) ---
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
        # --- Your existing stats logic (looks correct) ---
        try:
            user_count = User.objects.count()
            customer_count = User.objects.filter(role=User.Role.CUSTOMER).count()
            vendor_count = User.objects.filter(role=User.Role.VENDOR).count()
            affiliate_count = User.objects.filter(role=User.Role.AFFILIATE).count()

            product_count = Product.objects.count() if Product else 'N/A'
            order_count = Order.objects.count() if Order else 'N/A'
            # Ensure 'status' field exists and 'pending' is a valid value in Order model
            pending_order_count = Order.objects.filter(status='pending').count() if Order else 'N/A'

            stats_data = {
                "totalUsers": user_count,
                "customerCount": customer_count,
                "vendorCount": vendor_count,
                "affiliateCount": affiliate_count,
                "totalProducts": product_count,
                "totalOrders": order_count,
                "pendingOrders": pending_order_count,
            }
            logger.info(f"Admin stats requested by {request.user.username}")
            return Response(stats_data)
        except Exception as e:
            logger.error(f"Error fetching admin stats for {request.user.username}: {e}", exc_info=True)
            return Response({"error": "Could not retrieve admin statistics."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        # --- End of stats logic ---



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
        Return the user object to be updated.
        For simplicity, we currently allow any authenticated user to update themselves.
        You can add role-based checks here if needed (e.g., only admins can update other users).
        """
        user_id = self.kwargs.get('pk')  # Assuming your URL has a user ID parameter
        if user_id:
            try:
                return User.objects.get(pk=user_id)
            except User.DoesNotExist:
                return None
        else:
            # If no ID provided in URL, assume user is updating their own profile
            return self.request.user

    def update(self, request, *args, **kwargs):
        """
        Handles the update request.
        If updating the role to 'CUSTOMER' and no affiliate code exists, generate and assign one.
        """
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        if not instance:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)

        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)

        # Check for role change to CUSTOMER and no affiliate code
        if 'role' in serializer.validated_data and serializer.validated_data['role'] == User.Role.CUSTOMER and not instance.affiliate_code:
            instance.affiliate_code = uuid.uuid4().hex[:10].upper()

        self.perform_update(serializer)

        if getattr(instance, '_prefetched_objects_cache', None):
            # If 'prefetch_related' has been applied to a queryset, we need to
            # forcibly invalidate the prefetch cache on the instance.
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)