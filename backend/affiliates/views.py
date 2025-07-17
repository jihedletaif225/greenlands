# affiliates/views.py
import logging
from decimal import Decimal
from urllib.parse import urljoin

from django.db.models import Sum, Q, Count
from django.db.models.functions import Coalesce # Import Coalesce

from rest_framework import generics, permissions, status, filters
from rest_framework.views import APIView
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

from orders.models import AffiliateReferral
from .serializers import (
    AffiliateStatsSerializer,
    AdminAffiliateReferralSerializer,
    AffiliateReferralSerializer # Used within AffiliateStatsSerializer
)
from users.permissions import IsRole # Assuming IsRole permission is in users app
from django.conf import settings # Ensure settings is imported
from users.models import User # Import User model

logger = logging.getLogger(__name__)

# =============================================================================
# AFFILIATE DASHBOARD VIEW
# =============================================================================

class AffiliateDashboardView(APIView):
    """
    Provides statistics and referral list for the logged-in affiliate.
    """
    permission_classes = [permissions.IsAuthenticated] # Any authenticated user can be an affiliate

    def get(self, request, *args, **kwargs):
        user = request.user
        print(f"Debug: User {user.username} accessing affiliate dashboard")
        print(f"Debug: User affiliate_code: {user.affiliate_code}")

        if not user.affiliate_code:
            # Should not happen if code is generated on save, but good check
            logger.warning(f"User {user.username} accessed affiliate dashboard but has no affiliate code.")
            print(f"Debug: User {user.username} has no affiliate_code, returning 404")
            return Response({"detail": "Affiliate code not found."}, status=status.HTTP_404_NOT_FOUND)

        print(f"Debug: User {user.username} has affiliate_code: {user.affiliate_code}")

        # Base URL for referral links (adjust if frontend URL is different)
        # Use FRONTEND_URL from settings if defined, otherwise fallback to request host
        frontend_base_url = getattr(settings, 'FRONTEND_URL', request.build_absolute_uri('/'))
        referral_link_base = urljoin(frontend_base_url, f"?ref={user.affiliate_code}")

        # Query referrals for the current user
        referrals_qs = AffiliateReferral.objects.filter(affiliate=user)
        print(f"Debug: Found {referrals_qs.count()} referrals for user {user.username}")

        # Calculate aggregates
        aggregates = referrals_qs.aggregate(
            total_referrals=Count('id'),
            total_sales_from_referrals=Coalesce(
                Sum(
                    'order__total_amount', # Access total_amount from the related Order model
                    filter=Q(status__in=[
                        AffiliateReferral.ReferralStatus.COMPLETED,
                        AffiliateReferral.ReferralStatus.APPROVED,
                        AffiliateReferral.ReferralStatus.PAID
                    ])
                ),
                Decimal('0.00')
            ),
            pending_commission=Coalesce(Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.COMPLETED)), Decimal('0.00')),
            approved_commission=Coalesce(Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.APPROVED)), Decimal('0.00')),
            paid_commission=Coalesce(Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.PAID)), Decimal('0.00'))
        )

        print(f"Debug: Aggregates calculated: {aggregates}")

        # Get recent referrals (e.g., last 10)
        recent_referrals_qs = referrals_qs.order_by('-created_at')[:10]

        stats_data = {
            "affiliate_code": user.affiliate_code,
            "referral_link_base": referral_link_base,
            "total_referrals": aggregates['total_referrals'],
            "total_sales_from_referrals": aggregates['total_sales_from_referrals'],
            "pending_commission": aggregates['pending_commission'],
            "approved_commission": aggregates['approved_commission'],
            "paid_commission": aggregates['paid_commission'],
            "referrals": recent_referrals_qs,
        }

        print(f"Debug: Stats data prepared: {stats_data}")

        serializer = AffiliateStatsSerializer(instance=stats_data)
        print(f"Debug: Serializer data: {serializer.data}")

        return Response(serializer.data, status=status.HTTP_200_OK)

# =============================================================================
# ADMIN REFERRAL MANAGEMENT VIEWS
# =============================================================================

class AdminAffiliateReferralListView(generics.ListAPIView):
    """Admin view to list all affiliate referrals with filtering."""
    queryset = AffiliateReferral.objects.select_related('affiliate', 'referred_user', 'order').all()
    serializer_class = AdminAffiliateReferralSerializer
    permission_classes = [permissions.IsAdminUser] # Or use IsRole with ADMIN
    # required_role = User.Role.ADMIN # If using IsRole
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'affiliate__username', 'referred_user__username']
    search_fields = ['affiliate__username', 'referred_user__username', 'order__id']
    ordering_fields = ['created_at', 'updated_at', 'commission_amount', 'status']
    ordering = ['-created_at']

class AdminAffiliateReferralDetailView(generics.RetrieveUpdateAPIView):
    """Admin view to retrieve and update the status of a specific referral."""
    queryset = AffiliateReferral.objects.select_related('affiliate', 'referred_user', 'order').all()
    serializer_class = AdminAffiliateReferralSerializer
    permission_classes = [permissions.IsAdminUser] # Or use IsRole with ADMIN
    # required_role = User.Role.ADMIN # If using IsRole
    lookup_field = 'pk'
    # Admins can only update the 'status' field via this endpoint (as defined in serializer)