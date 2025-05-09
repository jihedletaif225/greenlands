# affiliates/models.py
from django.db import models
from django.conf import settings
from django.utils.translation import gettext_lazy as _

# Assuming your related models are in these apps
# Adjust imports if your structure is different
from products.models import Product
from orders.models import Order

class AffiliateReferral(models.Model):
    """
    Tracks a referral made by an affiliate that potentially leads to an order.
    """
    class ReferralStatus(models.TextChoices):
        PENDING = 'PENDING', _('Pending')      # Referral captured, order not yet paid/completed
        COMPLETED = 'COMPLETED', _('Completed')  # Order paid/completed, commission earned (pending approval)
        APPROVED = 'APPROVED', _('Approved')    # Commission approved for payout
        PAID = 'PAID', _('Paid')            # Commission paid out
        CANCELLED = 'CANCELLED', _('Cancelled')  # Order cancelled or commission rejected

    affiliate = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL, # Keep referral record even if affiliate user is deleted
        null=True,
        related_name='referrals_made',
        help_text="The user who referred the customer."
    )
    referred_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL, # Keep record if referred user is deleted
        null=True,
        blank=True, # Can be anonymous initially if tracked via cookie before signup/login
        related_name='referred_by',
        help_text="The customer who was referred (might be null if tracked before login)."
    )
    order = models.OneToOneField(
        Order,
        on_delete=models.SET_NULL, # Keep referral record if order is deleted
        null=True, blank=True, # Link to order once created
        related_name='referral',
        help_text="The order placed by the referred user."
    )
    # product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True, blank=True) # Optional: Link to specific product clicked? Might be too granular. Let's omit for now.
    commission_amount = models.DecimalField(
        max_digits=10, decimal_places=2, default=0.00,
        help_text="Calculated commission amount for this referral."
    )
    status = models.CharField(
        max_length=20,
        choices=ReferralStatus.choices,
        default=ReferralStatus.PENDING,
        help_text="The current status of the referral commission."
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        affiliate_username = self.affiliate.username if self.affiliate else 'N/A'
        order_id = self.order.id if self.order else 'No Order Yet'
        return f"Referral by {affiliate_username} - Order: {order_id} - Status: {self.get_status_display()}"

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Affiliate Referral"
        verbose_name_plural = "Affiliate Referrals"