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


# Affiliate models moved to 'affiliates' app
