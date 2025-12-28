# orders/signals.py
import logging
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Order
from django.utils import timezone
from django.conf import settings
from decimal import Decimal
from affiliates.models import AffiliateReferral, AffiliatePayoutRequest

logger = logging.getLogger(__name__)

def _calculate_per_product_commission(order: Order) -> Decimal:
    """
    Calculates the total commission for an order by summing up
    the commission for each eligible product in the order.
    This is the standard for per-product commission systems.
    """
    total_commission = Decimal('0.00')
    # Eager load products to avoid N+1 queries in the loop
    order_items = order.items.select_related('product').all()

    for item in order_items:
        # Check if the product exists, is affiliate-enabled, and has a valid commission rate > 0
        if (item.product and
            item.product.affiliate_enabled and
            item.product.affiliate_commission_rate and
            item.product.affiliate_commission_rate > 0):

            item_total = item.get_item_total() # price * quantity
            commission_rate = item.product.affiliate_commission_rate
            item_commission = item_total * commission_rate
            total_commission += item_commission
            logger.debug(f"Commission for Order {order.id}, Item '{item.product.title}': {item_total} * {commission_rate} = {item_commission}")

    return total_commission.quantize(Decimal("0.01"))

@receiver(post_save, sender=Order)
def create_or_update_affiliate_referral(sender, instance, created, **kwargs):
    """
    Listen for an Order being saved.
    - If updated (e.g., to DELIVERED, CANCELLED), update the associated referral accordingly.
    """
    # --- On Order Creation ---
    # (No longer handled here; now handled in the order creation view after items are saved)

    # --- On Order Update ---
    if not created:
        # --- Handle COD order completion ---
        if (not instance.completed_at and
                instance.payment_method == Order.PaymentMethodChoices.CASH_ON_DELIVERY and
                instance.status == Order.StatusChoices.DELIVERED):
            instance.completed_at = timezone.now()
            instance.save(update_fields=['completed_at'])
            try:
                referral = instance.referral
                if referral.status == AffiliateReferral.ReferralStatus.PENDING:
                    logger.info(f"Signal: Processing per-product commission for COD Order {instance.id}...")
                    commission_amount = _calculate_per_product_commission(instance)
                    referral.commission_amount = commission_amount
                    referral.status = AffiliateReferral.ReferralStatus.COMPLETED
                    referral.save(update_fields=['commission_amount', 'status'])
                    logger.info(f"Signal: Referral {referral.id} updated to COMPLETED with total commission {referral.commission_amount}.")
            except AffiliateReferral.DoesNotExist:
                logger.info(f"Signal: Order {instance.id} updated to DELIVERED but has no referral. Skipping commission processing.")
                pass
            except Exception as e:
                logger.error(f"Signal: Error updating referral for Order {instance.id}: {e}", exc_info=True)

        # --- NEW: Handle Order Cancellation/Failure for any payment type ---
        elif instance.status in [Order.StatusChoices.CANCELLED, Order.StatusChoices.FAILED]:
            try:
                referral = instance.referral
                if referral.status not in [AffiliateReferral.ReferralStatus.PAID, AffiliateReferral.ReferralStatus.CANCELLED]:
                    logger.info(f"Signal: Order {instance.id} status changed to {instance.status}. Cancelling associated referral {referral.id}.")
                    referral.status = AffiliateReferral.ReferralStatus.CANCELLED
                    referral.save(update_fields=['status'])
                    logger.info(f"Signal: Referral {referral.id} status updated to CANCELLED.")
            except AffiliateReferral.DoesNotExist:
                pass
            except Exception as e:
                logger.error(f"Signal: Error cancelling referral for Order {instance.id}: {e}", exc_info=True)

@receiver(post_save, sender=AffiliatePayoutRequest)
def update_commission_status_on_payout(sender, instance, created, **kwargs):
    """
    When a payout request is marked as PAID, update the corresponding commission status.
    """
    if not created and instance.status == AffiliatePayoutRequest.PayoutStatus.PAID:
        # Find the affiliate's approved referrals and mark them as PAID
        AffiliateReferral.objects.filter(
            affiliate=instance.affiliate,
            status=AffiliateReferral.ReferralStatus.APPROVED
        ).update(status=AffiliateReferral.ReferralStatus.PAID)
        logger.info(f"Updated commission status to PAID for affiliate {instance.affiliate.username} after payout {instance.id} was marked as paid.")