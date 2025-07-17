
# users/models.py
from datetime import timedelta, timezone
import uuid
from django.db import models
from django.contrib.auth.models import AbstractUser

def generate_unique_affiliate_code():
    """Generates a unique affiliate code."""
    return uuid.uuid4().hex[:10].upper() # Example: 10-char uppercase hex

class User(AbstractUser):
    # ... (rest of your User model is correct) ...
    class Role(models.TextChoices):
        ADMIN = "ADMIN", "Admin"
        VENDOR = "VENDOR", "Vendor"
        AFFILIATE = "AFFILIATE", "Affiliate"
        CUSTOMER = "CUSTOMER", "Customer"

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.CUSTOMER)
    email = models.EmailField(unique=True, blank=False, help_text="Required. Used for login and notifications.")

    # Custom name field for easier API handling
    name = models.CharField(
        max_length=255, 
        blank=True, 
        null=True,
        help_text="Full name of the user (display name)"
    )

    # New Affiliate Code field
    affiliate_code = models.CharField(
        max_length=15,
        unique=True,
        blank=True, # Allow blank initially
        null=True,  # Allow null initially
        default=None, # Explicitly default to None
        help_text="Unique code for affiliate URL referrals."
    )

    # New field specifically for memorable checkout coupons.
    coupon_code = models.CharField(
        max_length=20,
        unique=True,
        null=True,
        blank=True,
        help_text="Optional: A memorable, unique coupon code for this affiliate to share."
    )

    def __str__(self):
        status = "Active" if self.is_active else "Inactive (Pending Verification)"
        return f"{self.username} ({self.role}) - {status}"

    def save(self, *args, **kwargs):
        # Generate an affiliate_code for any user who doesn't have one.
        if not self.affiliate_code:
            self.affiliate_code = generate_unique_affiliate_code()
        
        # Set name from first_name + last_name if name is empty but first/last exist
        if not self.name and (self.first_name or self.last_name):
            self.name = f"{self.first_name} {self.last_name}".strip()
        
        super().save(*args, **kwargs)

    @property
    def display_name(self):
        """Return the best available name for display."""
        if self.name:
            return self.name
        elif self.first_name or self.last_name:
            return f"{self.first_name} {self.last_name}".strip()
        else:
            return self.username

class Profile(models.Model):
    # ... (Profile model is correct) ...
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    bio = models.TextField(blank=True, null=True)
    image = models.ImageField(upload_to='profiles/', blank=True, null=True)

    def __str__(self):
        return f"Profile of {self.user.username}"

class Address(models.Model):
    """User address model for shipping and billing addresses."""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='addresses')
    street_address = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    postal_code = models.CharField(max_length=20)
    country = models.CharField(max_length=100, default='United States')
    is_default_shipping = models.BooleanField(default=False)
    is_default_billing = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Addresses"
        ordering = ['-is_default_shipping', '-is_default_billing', '-created_at']

    def __str__(self):
        return f"{self.street_address}, {self.city}, {self.state}"

    def save(self, *args, **kwargs):
        # Ensure only one default shipping and one default billing address per user
        if self.is_default_shipping:
            Address.objects.filter(user=self.user, is_default_shipping=True).exclude(pk=self.pk).update(is_default_shipping=False)
        if self.is_default_billing:
            Address.objects.filter(user=self.user, is_default_billing=True).exclude(pk=self.pk).update(is_default_billing=False)
        super().save(*args, **kwargs)

# Ensure the VerificationCode model is still completely removed/commented out


# def default_expires_at(): # Add this dummy function back temporarily
#     # The actual return value doesn't matter much here,
#     # it just needs to exist for makemigrations to load migration 0003.
#     return timezone.now() + timedelta(minutes=1)
# # --- END TEMPORARY ADDITIONS ---
