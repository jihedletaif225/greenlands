#  affiliates/tasks.py
from celery import shared_task
from django.utils import timezone
from datetime import timedelta
from orders.models import Order, AffiliateReferral, StatusChoices

# Your business rule: 30-day hold period for commissions
COMMISSION_HOLD_PERIOD_DAYS = 30

@shared_task
def approve_eligible_commissions():
    """
    Finds completed referrals that are past the hold period and approves them.
    """
    # Calculate the cutoff date
    approval_cutoff_date = timezone.now() - timedelta(days=COMMISSION_HOLD_PERIOD_DAYS)

    # Find referrals that are 'COMPLETED' and whose order was completed before the cutoff date.
    # This ensures the 30-day period has passed.
    eligible_referrals = AffiliateReferral.objects.filter(
        status=AffiliateReferral.ReferralStatus.COMPLETED,
        order__completed_at__lt=approval_cutoff_date # Assuming you have a `completed_at` timestamp on your Order model
    )

    approved_count = 0
    for referral in eligible_referrals:
        # Final check: ensure the order wasn't cancelled or refunded in the meantime
        if referral.order.status not in [StatusChoices.CANCELLED, StatusChoices.FAILED]: # Add a REFUNDED status if you have one
            referral.status = AffiliateReferral.ReferralStatus.APPROVED
            referral.save(update_fields=['status'])
            approved_count += 1
            # You could also trigger a notification to the affiliate here
    
    return f"Approved {approved_count} referrals."
