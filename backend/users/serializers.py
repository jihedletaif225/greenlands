
# c:\projects\ecom-affiliate-platform\backend\users\serializers.py

import uuid # <-- Add this import
from rest_framework import serializers
from .models import User, Profile, Address
# Remove VerificationCode import as the model is deleted
# from .models import VerificationCode
from django.utils.translation import gettext_lazy as _ # <-- Add this import if needed for error messages
# Remove PhoneNumberField import if phone_number is not used for input anywhere
# from phonenumber_field.serializerfields import PhoneNumberField
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

# --- User Serializer ---
class UserSerializer(serializers.ModelSerializer):
    """ Serializer for displaying User information. """
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'name', 'role', 'is_active', 'affiliate_code']
        read_only_fields = ['is_active', 'role'] # Role might be set only at registration or by admin
    
    def update(self, instance, validated_data):
        """Handle name updates directly."""
        # The name field is now directly on the model, so no special handling needed
        return super().update(instance, validated_data)

# --- Address Serializer ---
class AddressSerializer(serializers.ModelSerializer):
    """ Serializer for user addresses. """
    class Meta:
        model = Address
        fields = ['id', 'street_address', 'city', 'state', 'postal_code', 'country', 
                 'is_default_shipping', 'is_default_billing', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate(self, data):
        """ Ensure only one default shipping and one default billing address per user. """
        user = self.context['request'].user
        instance = self.instance
        
        # Check for default shipping address
        if data.get('is_default_shipping', False):
            existing_default_shipping = Address.objects.filter(
                user=user, 
                is_default_shipping=True
            ).exclude(pk=instance.pk if instance else None)
            if existing_default_shipping.exists():
                raise serializers.ValidationError(
                    "You can only have one default shipping address."
                )
        
        # Check for default billing address
        if data.get('is_default_billing', False):
            existing_default_billing = Address.objects.filter(
                user=user, 
                is_default_billing=True
            ).exclude(pk=instance.pk if instance else None)
            if existing_default_billing.exists():
                raise serializers.ValidationError(
                    "You can only have one default billing address."
                )
        
        return data

# --- Registration Serializer ---
class RegisterSerializer(serializers.ModelSerializer):
    """ Serializer for user registration using email verification. """
    password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'})

    class Meta:
        model = User
        # Fields required for registration
        fields = ['username', 'email', 'password', 'role'] # Role is included if users select it on signup

    def validate_email(self, value):
        """ Ensure email is provided and unique (uniqueness checked by model). """
        if not value:
            raise serializers.ValidationError("Email is required.")
        # Optional: Add more complex email format validation if needed
        return value

    def create(self, validated_data):
        """ Creates a new user instance, sets password correctly, and marks as inactive. """
        # Create user with is_active=False for email verification
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
            role=validated_data.get('role', User.Role.CUSTOMER), # Default role if not provided
            is_active=False # Ensure user starts as inactive
        )        
        return user

# --- Profile Serializer ---
class ProfileSerializer(serializers.ModelSerializer):
    """ Serializer for the user Profile model. """
    # Display nested user details, but read-only in the context of profile update/retrieve
    user = UserSerializer(read_only=True)

    class Meta:
        model = Profile
        fields = ['user', 'bio', 'image']
        # Optionally make bio/image read_only depending on permissions
        # read_only_fields = ['user']

# --- Resend Verification Serializer ---
class ResendVerificationSerializer(serializers.Serializer):
    """ Serializer for requesting a new verification link. Expects only email. """
    email = serializers.EmailField(write_only=True, required=True)

# --- Password Reset Serializers ---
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

# --- VerifyAccountSerializer ---
# REMOVED - This serializer is not needed for URL-based verification.
# The view extracts uidb64 and token directly from the URL path.

# --- Custom Token Obtain Pair Serializer (Login) ---
class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Customizes the JWT login response and prevents inactive users from logging in.
    """
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        # Optional: Add custom claims to the token payload if needed
        # token['role'] = user.role
        return token

    def validate(self, attrs):
        # Perform default validation (finds user, checks password)
        data = super().validate(attrs)

        user = self.user # Get the user object after validation

        # Check if the user is active AFTER default validation succeeds
        if not user.is_active:
            # Log this attempt if desired
            # logger.warning(f"Login attempt failed for inactive user: {user.username}")
            raise serializers.ValidationError(
                {"detail": "Account is inactive. Please check your email to verify your account."},
                code='inactive_account' # Custom error code
            )

        # Add user details to the response payload along with tokens
        data['user'] = {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'name': user.display_name,
            'role': user.role,
            'is_active': user.is_active,
            'affiliate_code': user.affiliate_code, # <-- Make sure to include the code here
        }

        # --- Add this logic ---
        # Assign affiliate code during login if customer and doesn't have one
        if user.role == User.Role.CUSTOMER and not getattr(user, 'affiliate_code', None):
            user.affiliate_code = uuid.uuid4().hex[:10].upper() # Generate code
            user.save(update_fields=['affiliate_code'])
            data['user']['affiliate_code'] = user.affiliate_code # Update the code in the response data
        # --- End of added logic ---
        return data
