# affiliates/urls.py
from django.urls import path
from .views import (
    AffiliateDashboardView,
    AdminAffiliateReferralListView,
    AdminAffiliateReferralDetailView,
)

urlpatterns = [
    # Affiliate facing URLs
    path('dashboard/', AffiliateDashboardView.as_view(), name='affiliate-dashboard'),

    # Admin facing URLs
    path('admin/referrals/', AdminAffiliateReferralListView.as_view(), name='admin-referral-list'),
    path('admin/referrals/<int:pk>/', AdminAffiliateReferralDetailView.as_view(), name='admin-referral-detail'),
]