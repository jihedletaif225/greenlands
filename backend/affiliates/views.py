# affiliates/views.py
import logging
from decimal import Decimal
from urllib.parse import urljoin

from django.db.models import Sum, Q, Count
from django.conf import settings

from rest_framework import generics, permissions, status, filters
from rest_framework.views import APIView
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

from .models import AffiliateReferral
from .serializers import (
    AffiliateStatsSerializer,
    AdminAffiliateReferralSerializer,
    AffiliateReferralSerializer # Used within AffiliateStatsSerializer
)
from users.permissions import IsRole # Assuming IsRole permission is in users app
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

        if not user.affiliate_code:
            # Should not happen if code is generated on save, but good check
            logger.warning(f"User {user.username} accessed affiliate dashboard but has no affiliate code.")
            return Response({"detail": "Affiliate code not found."}, status=status.HTTP_404_NOT_FOUND)

        # Base URL for referral links (adjust if frontend URL is different)
        # Use FRONTEND_URL from settings if defined, otherwise fallback to request host
        frontend_base_url = getattr(settings, 'FRONTEND_URL', request.build_absolute_uri('/'))
        referral_link_base = urljoin(frontend_base_url, f"?ref={user.affiliate_code}")

        # Query referrals for the current user
        referrals_qs = AffiliateReferral.objects.filter(affiliate=user)

        # Calculate aggregates
        aggregates = referrals_qs.aggregate(
            total_referrals=Count('id'),
            pending_commission=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.COMPLETED)), # Commission earned but not yet approved
            approved_commission=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.APPROVED)), # Approved, awaiting payout
            paid_commission=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.PAID)) # Already paid out
        )

        # Get recent referrals (e.g., last 10)
        recent_referrals = referrals_qs.order_by('-created_at')[:10]
        referrals_serializer = AffiliateReferralSerializer(recent_referrals, many=True)

        stats_data = {
            "affiliate_code": user.affiliate_code,
            "referral_link_base": referral_link_base,
            "total_referrals": aggregates.get('total_referrals', 0),
            "pending_commission": aggregates.get('pending_commission', Decimal('0.00')) or Decimal('0.00'),
            "approved_commission": aggregates.get('approved_commission', Decimal('0.00')) or Decimal('0.00'),
            "paid_commission": aggregates.get('paid_commission', Decimal('0.00')) or Decimal('0.00'),
            "referrals": referrals_serializer.data
        }

        serializer = AffiliateStatsSerializer(data=stats_data) # Use data= for validation if needed, or instance= if passing an object
        serializer.is_valid() # Populate .data, even though read-only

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