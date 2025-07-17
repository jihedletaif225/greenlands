# orders/models.py

from django.db import models
from django.conf import settings
from decimal import Decimal
from django.utils.translation import gettext_lazy as _
from django.utils import timezone

# If your Product model is in the 'products' app
# from products.models import Product
# Using string reference 'products.Product' is often safer to avoid circular imports

class Order(models.Model):
    """
    Represents a customer order.
    """
    class StatusChoices(models.TextChoices):
        PENDING = 'PENDING', 'Pending'           # Order created, awaiting payment (Stripe) or confirmation (COD/Check)
        PROCESSING = 'PROCESSING', 'Processing' # Payment/Confirmation received, preparing shipment
        PAID = 'PAID', 'Paid'                   # Explicitly Paid (mainly via Stripe webhook)
        SHIPPED = 'SHIPPED', 'Shipped'           # Order shipped
        DELIVERED = 'DELIVERED', 'Delivered'     # Order delivered
        CANCELLED = 'CANCELLED', 'Cancelled'     # Order cancelled
        FAILED = 'FAILED', 'Failed'             # Payment failed (Stripe)

    # --- NEW: Payment Method ---
    class PaymentMethodChoices(models.TextChoices):
        STRIPE = 'STRIPE', 'Stripe'
        CASH_ON_DELIVERY = 'COD', 'Cash on Delivery'
        # CHECK = 'CHECK', 'Check'
        # Add other methods as needed

    payment_method = models.CharField(
        max_length=20,
        choices=PaymentMethodChoices.choices,
        default=PaymentMethodChoices.STRIPE # Or choose a different default if applicable
    )
    # --- END NEW ---

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='orders'
    )

    # NEW: Direct link to the affiliate who referred this order.
    # This is the crucial link that our new signal will use.
    referred_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='referred_orders',
        help_text="The affiliate user who referred this order."
    )
    # --- MODIFIED: Stripe Payment Intent ID ---
    # Removed unique=True because non-Stripe orders won't have one,
    # and multiple orders could have NULL here. Still indexed for Stripe lookups.
    stripe_payment_intent_id = models.CharField(
        max_length=255,
        unique=False, # <-- CHANGED: Allow multiple NULLs
        null=True,
        blank=True,
        db_index=True
    )
    # --- END MODIFIED ---

    total_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00')
    )

    status = models.CharField(
        max_length=20,
        choices=StatusChoices.choices,
        default=StatusChoices.PENDING,
        db_index=True
    )

    # Use only text fields for addresses
    shipping_address = models.TextField(blank=True, null=True)
    billing_address = models.TextField(blank=True, null=True)

    phone_number = models.CharField(
        max_length=20, # Adjust max_length if needed for international numbers
        blank=False,  # Align with CreateOrderSerializer requirement
        null=False,   # Align with CreateOrderSerializer requirement
        verbose_name="Phone Number"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    completed_at = models.DateTimeField(
        null=True,
        blank=True,
        db_index=True,
        help_text="Timestamp when the order was successfully paid (Stripe) or delivered (COD)."
    )

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Order"
        verbose_name_plural = "Orders"

    def __str__(self):
        user_display = self.user.get_username() if self.user else "Guest"
        return f"Order #{self.id} ({self.payment_method}) by {user_display} ({self.phone_number}) - {self.status}"

    def get_shipping_address_display(self):
        """Get the shipping address as a formatted string."""
        if self.shipping_address:
            return self.shipping_address
        return "No shipping address"

    def get_billing_address_display(self):
        """Get the billing address as a formatted string."""
        if self.billing_address:
            return self.billing_address
        return "No billing address"

    def save(self, *args, **kwargs):
        # For COD: If being set to DELIVERED, ensure also marked as PAID (for reporting, etc.)
        # But keep status as DELIVERED
        # (If you have a paid_at or is_paid field, set it here)
        super().save(*args, **kwargs)


class OrderItem(models.Model):
    """
    Represents a single item within an order.
    (No changes needed here for payment method)
    """
    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name='items'
    )
    product = models.ForeignKey(
        'products.Product',
        on_delete=models.SET_NULL,
        null=True,
        related_name='order_items'
    )
    quantity = models.PositiveIntegerField(default=1)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    product_title = models.CharField(max_length=255, blank=True)

    class Meta:
        verbose_name = "Order Item"
        verbose_name_plural = "Order Items"

    def __str__(self):
        title = self.product_title or (self.product.title if self.product else "Deleted Product")
        return f"{self.quantity} x {title} in Order #{self.order.id}"

    def get_item_total(self):
        return self.quantity * self.price

    def save(self, *args, **kwargs):
        if not self.product_title and self.product:
            self.product_title = self.product.title
        super().save(*args, **kwargs)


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
        on_delete=models.CASCADE, # If the order is deleted, this referral is no longer relevant.
        related_name='referral',
        help_text="The order placed by the referred user."
    )
    commission_amount = models.DecimalField(
        max_digits=10, decimal_places=2, default=0.00,
        help_text="Calculated commission amount for this referral."
    )
    status = models.CharField(
        max_length=20,
        choices=ReferralStatus.choices,
        default=ReferralStatus.PENDING,
        db_index=True,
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


class AffiliatePayoutRequest(models.Model):
    """
    Tracks payout requests made by affiliates.
    """
    class PayoutStatus(models.TextChoices):
        PENDING = 'PENDING', _('Pending')      # Request submitted, awaiting admin review
        APPROVED = 'APPROVED', _('Approved')    # Admin approved, ready for payout
        PAID = 'PAID', _('Paid')               # Payout completed
        REJECTED = 'REJECTED', _('Rejected')    # Request rejected by admin

    class PaymentMethod(models.TextChoices):
        PAYPAL = 'PAYPAL', _('PayPal')
        BANK_TRANSFER = 'BANK_TRANSFER', _('Bank Transfer')
        POST_TRANSFER = 'POST_TRANSFER', _('Post Transfer')
        WISE = 'WISE', _('Wise')
        OTHER = 'OTHER', _('Other')

    affiliate = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='payout_requests',
        help_text="The affiliate requesting the payout."
    )
    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        help_text="Amount requested for payout."
    )
    payment_method = models.CharField(
        max_length=20,
        choices=PaymentMethod.choices,
        default=PaymentMethod.PAYPAL,
        help_text="Preferred payment method for this payout."
    )
    payment_details = models.TextField(
        blank=True,
        null=True,
        help_text="Payment details (PayPal email, bank account, etc.)"
    )
    status = models.CharField(
        max_length=20,
        choices=PayoutStatus.choices,
        default=PayoutStatus.PENDING,
        db_index=True,
        help_text="Current status of the payout request."
    )
    notes = models.TextField(
        blank=True,
        null=True,
        help_text="Admin notes for approval/rejection reasons."
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.affiliate.username} requested ${self.amount} ({self.status})"

    def save(self, *args, **kwargs):
        # Check if status is being changed to PAID
        if self.pk:  # Only for updates, not new instances
            old_instance = AffiliatePayoutRequest.objects.get(pk=self.pk)
            if old_instance.status != self.status and self.status == self.PayoutStatus.PAID:
                # Update commission status when payout is marked as PAID
                from .models import AffiliateReferral
                AffiliateReferral.objects.filter(
                    affiliate=self.affiliate,
                    status=AffiliateReferral.ReferralStatus.APPROVED
                ).update(status=AffiliateReferral.ReferralStatus.PAID)
        
        super().save(*args, **kwargs)

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Affiliate Payout Request"
        verbose_name_plural = "Affiliate Payout Requests"


class AffiliateTermsAcceptance(models.Model):
    """
    Tracks when affiliates accept the terms and conditions.
    """
    affiliate = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='terms_acceptances',
        help_text="The affiliate who accepted the terms."
    )
    terms_version = models.CharField(
        max_length=50,
        help_text="Version of the terms accepted (e.g., '1.0', '2.1')."
    )
    accepted_at = models.DateTimeField(auto_now_add=True)
    ip_address = models.GenericIPAddressField(
        null=True, 
        blank=True,
        help_text="IP address from which terms were accepted."
    )
    user_agent = models.TextField(
        blank=True,
        help_text="User agent string when terms were accepted."
    )

    class Meta:
        ordering = ['-accepted_at']
        verbose_name = "Affiliate Terms Acceptance"
        verbose_name_plural = "Affiliate Terms Acceptances"
        unique_together = ['affiliate', 'terms_version']

    def __str__(self):
        return f"{self.affiliate.username} - Terms v{self.terms_version} - {self.accepted_at.strftime('%Y-%m-%d')}"


class AffiliateTerms(models.Model):
    """
    Stores different versions of affiliate terms and conditions.
    """
    version = models.CharField(
        max_length=50,
        unique=True,
        help_text="Version identifier (e.g., '1.0', '2.1')."
    )
    title = models.CharField(
        max_length=200,
        help_text="Title of the terms version."
    )
    content = models.TextField(
        help_text="Full terms and conditions content (HTML supported)."
    )
    is_active = models.BooleanField(
        default=False,
        help_text="Whether this version is currently active for new affiliates."
    )
    effective_date = models.DateField(
        help_text="Date when these terms become effective."
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-effective_date', '-version']
        verbose_name = "Affiliate Terms"
        verbose_name_plural = "Affiliate Terms"

    def __str__(self):
        return f"Terms v{self.version} - {self.title}"

    def save(self, *args, **kwargs):
        # Ensure only one version is active at a time
        if self.is_active:
            AffiliateTerms.objects.exclude(pk=self.pk).update(is_active=False)
        super().save(*args, **kwargs)


class AffiliateFraudFlag(models.Model):
    """
    Tracks fraud flags and suspicious activities for affiliates.
    """
    class FlagType(models.TextChoices):
        SUSPICIOUS_IP = 'SUSPICIOUS_IP', _('Suspicious IP Activity')
        MULTIPLE_ACCOUNTS = 'MULTIPLE_ACCOUNTS', _('Multiple Accounts')
        SELF_REFERRAL = 'SELF_REFERRAL', _('Self Referral')
        RAPID_ORDERS = 'RAPID_ORDERS', _('Rapid Order Pattern')
        HIGH_VALUE_SUSPICION = 'HIGH_VALUE_SUSPICION', _('High Value Suspicion')
        UNUSUAL_PATTERN = 'UNUSUAL_PATTERN', _('Unusual Activity Pattern')
        PAYMENT_FRAUD = 'PAYMENT_FRAUD', _('Payment Fraud')
        TERMS_VIOLATION = 'TERMS_VIOLATION', _('Terms Violation')

    class Severity(models.TextChoices):
        LOW = 'LOW', _('Low')
        MEDIUM = 'MEDIUM', _('Medium')
        HIGH = 'HIGH', _('High')
        CRITICAL = 'CRITICAL', _('Critical')

    class Status(models.TextChoices):
        PENDING = 'PENDING', _('Pending Review')
        INVESTIGATING = 'INVESTIGATING', _('Under Investigation')
        RESOLVED = 'RESOLVED', _('Resolved')
        CONFIRMED = 'CONFIRMED', _('Confirmed Fraud')
        FALSE_POSITIVE = 'FALSE_POSITIVE', _('False Positive')

    affiliate = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='fraud_flags',
        help_text="The affiliate flagged for suspicious activity."
    )
    flag_type = models.CharField(
        max_length=50,
        choices=FlagType.choices,
        help_text="Type of fraud flag."
    )
    severity = models.CharField(
        max_length=20,
        choices=Severity.choices,
        default=Severity.MEDIUM,
        help_text="Severity level of the fraud flag."
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        help_text="Current status of the fraud investigation."
    )
    description = models.TextField(
        help_text="Detailed description of the suspicious activity."
    )
    evidence = models.JSONField(
        default=dict,
        blank=True,
        help_text="Supporting evidence and data for the flag."
    )
    ip_address = models.GenericIPAddressField(
        null=True,
        blank=True,
        help_text="IP address associated with the suspicious activity."
    )
    user_agent = models.TextField(
        blank=True,
        help_text="User agent string from the suspicious activity."
    )
    admin_notes = models.TextField(
        blank=True,
        help_text="Admin notes and investigation details."
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    resolved_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text="When the flag was resolved."
    )
    resolved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='resolved_fraud_flags',
        help_text="Admin who resolved the flag."
    )

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Affiliate Fraud Flag"
        verbose_name_plural = "Affiliate Fraud Flags"

    def __str__(self):
        return f"{self.affiliate.username} - {self.get_flag_type_display()} - {self.get_severity_display()}"

    def save(self, *args, **kwargs):
        # Auto-update resolved_at when status changes to resolved
        if self.status in [self.Status.RESOLVED, self.Status.CONFIRMED, self.Status.FALSE_POSITIVE]:
            if not self.resolved_at:
                self.resolved_at = timezone.now()
        super().save(*args, **kwargs)


class AffiliateFraudRule(models.Model):
    """
    Configurable rules for fraud detection.
    """
    class RuleType(models.TextChoices):
        COMMISSION_THRESHOLD = 'COMMISSION_THRESHOLD', _('Commission Threshold')
        ORDER_FREQUENCY = 'ORDER_FREQUENCY', _('Order Frequency')
        IP_SUSPICION = 'IP_SUSPICION', _('IP Suspicion')
        PAYMENT_PATTERN = 'PAYMENT_PATTERN', _('Payment Pattern')
        GEOGRAPHIC_SUSPICION = 'GEOGRAPHIC_SUSPICION', _('Geographic Suspicion')

    name = models.CharField(
        max_length=100,
        unique=True,
        help_text="Name of the fraud detection rule."
    )
    rule_type = models.CharField(
        max_length=50,
        choices=RuleType.choices,
        help_text="Type of fraud detection rule."
    )
    description = models.TextField(
        help_text="Description of what this rule detects."
    )
    is_active = models.BooleanField(
        default=True,
        help_text="Whether this rule is currently active."
    )
    parameters = models.JSONField(
        default=dict,
        help_text="Rule parameters (thresholds, timeframes, etc.)."
    )
    severity = models.CharField(
        max_length=20,
        choices=AffiliateFraudFlag.Severity.choices,
        default=AffiliateFraudFlag.Severity.MEDIUM,
        help_text="Default severity for flags created by this rule."
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']
        verbose_name = "Affiliate Fraud Rule"
        verbose_name_plural = "Affiliate Fraud Rules"

    def __str__(self):
        return f"{self.name} ({self.get_rule_type_display()})"
