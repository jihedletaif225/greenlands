# affiliates/serializers.py
from rest_framework import serializers
from orders.models import AffiliateReferral
from users.serializers import UserSerializer # To show basic user info
from orders.serializers import CustomerOrderSerializer # To show basic order info (optional)

class AffiliateReferralSerializer(serializers.ModelSerializer):
    """
    Serializer for the Affiliate viewing their own referrals.
    Shows limited info about the referred user and order for privacy.
    """
    # Optionally show minimal referred user info (e.g., username)
    # referred_user = serializers.StringRelatedField()
    # Optionally show minimal order info (e.g., order ID and date)
    # order_id = serializers.IntegerField(source='order.id', read_only=True)
    # order_date = serializers.DateTimeField(source='order.created_at', read_only=True)

    status = serializers.CharField(source='get_status_display', read_only=True) # Show display name

    class Meta:
        model = AffiliateReferral
        fields = (
            'id',
            # 'order_id',
            # 'order_date',
            'commission_amount',
            'status',
            'created_at',
        )
        read_only_fields = fields

class AffiliateStatsSerializer(serializers.Serializer):
    """Serializer for affiliate dashboard statistics."""
    affiliate_code = serializers.CharField(read_only=True)
    referral_link_base = serializers.CharField(read_only=True)
    total_referrals = serializers.IntegerField(read_only=True)
    total_sales_from_referrals = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    pending_commission = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    approved_commission = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    paid_commission = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    referrals = AffiliateReferralSerializer(many=True, read_only=True) # Include list of recent referrals

class AdminAffiliateReferralSerializer(serializers.ModelSerializer):
    """
    Serializer for Admins managing AffiliateReferrals.
    Shows more details and allows status updates.
    """
    affiliate = UserSerializer(read_only=True) # Show affiliate details
    referred_user = UserSerializer(read_only=True) # Show referred user details
    # Optionally link to the full order details using a nested serializer or just ID
    order = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = AffiliateReferral
        fields = (
            'id',
            'affiliate',
            'referred_user',
            'order',
            'commission_amount',
            'status', # Status is updatable by admin
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id', 'affiliate', 'referred_user', 'order',
            'commission_amount', 'created_at', 'updated_at'
        ) # Only 'status' is writable here

    def validate_status(self, value):
        """Optional: Add validation for allowed status transitions by admin."""
        # Example: Admin can move from COMPLETED -> APPROVED -> PAID
        # Add more complex logic here if needed based on current status (self.instance.status)
        allowed_statuses = [choice[0] for choice in AffiliateReferral.ReferralStatus.choices]
        if value not in allowed_statuses:
             raise serializers.ValidationError(f"Invalid status '{value}'.")
        # You might want to restrict transitions, e.g., cannot go back from PAID to PENDING.
        return value