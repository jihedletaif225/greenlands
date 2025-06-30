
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
        super().save(*args, **kwargs)

class Profile(models.Model):
    # ... (Profile model is correct) ...
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    bio = models.TextField(blank=True, null=True)
    image = models.ImageField(upload_to='profiles/', blank=True, null=True)

    def __str__(self):
        return f"Profile of {self.user.username}"

# Ensure the VerificationCode model is still completely removed/commented out


# def default_expires_at(): # Add this dummy function back temporarily
#     # The actual return value doesn't matter much here,
#     # it just needs to exist for makemigrations to load migration 0003.
#     return timezone.now() + timedelta(minutes=1)
# # --- END TEMPORARY ADDITIONS ---
