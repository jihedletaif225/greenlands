
# orders/urls.py

from django.urls import path
# Import all necessary views from the views module
from .views import (
    # Order Creation & Webhook
    CreateOrderView,
    StripeWebhookView,

    # Customer Views
    OrderListView,          # Renamed from MyOrderListView
    OrderDetailView,

    # Vendor Views
    VendorOrderListView,
    VendorOrderDetailView,

    # Admin Views
    AdminOrderListView,
    AdminOrderDetailView,
    AffiliatePayoutRequestView,
    AffiliateBalanceView,
    AffiliateTermsView,
    AcceptAffiliateTermsView,
    AffiliateTermsAcceptanceView,
    fraud_detection_summary, run_fraud_detection, fraud_flags_list,
    update_fraud_flag, fraud_rules_list, create_fraud_rule, update_fraud_rule,
    # Payout Settings
    payout_settings_methods, add_payout_method, remove_payout_method, set_default_payout_method
)
from affiliates.views import AffiliateDashboardView

# Define URL patterns for the orders app
urlpatterns = [
    # --- Customer/General Order URLs ---
    # Endpoint for creating a new order
    path('orders/create/', CreateOrderView.as_view(), name='create-order'),

    # Endpoint for customers to list their own orders
    # GET /api/orders/
    path('orders/', OrderListView.as_view(), name='customer-order-list'),

    # Endpoint for customers to view details of a specific order
    # GET /api/orders/<pk>/
    path('orders/<int:pk>/', OrderDetailView.as_view(), name='customer-order-detail'),

    # --- Admin Order Management URLs ---
    # Endpoint for admins to list ALL orders (with filtering/searching)
    # GET /api/admin/orders/
    path('admin/orders/', AdminOrderListView.as_view(), name='admin-order-list'),

    # Endpoint for admins to view/update/partially update a specific order
    # GET, PUT, PATCH /api/admin/orders/<pk>/
    path('admin/orders/<int:pk>/', AdminOrderDetailView.as_view(), name='admin-order-detail'),

    # --- Webhooks ---
    # Endpoint for receiving Stripe webhook events
    # POST /api/webhooks/stripe/
    path('webhooks/stripe/', StripeWebhookView.as_view(), name='stripe-webhook'),
    path('my/orders/', VendorOrderListView.as_view(), name='my-vendor-orders'),
    path('my/orders/<int:pk>/', VendorOrderDetailView.as_view(), name='my-vendor-order-detail'),
    path('affiliates/payout-requests/', AffiliatePayoutRequestView.as_view(), name='affiliate-payout-requests'),
    path('affiliates/balance/', AffiliateBalanceView.as_view(), name='affiliate-balance'),
    path('affiliates/dashboard/', AffiliateDashboardView.as_view(), name='affiliate-dashboard'),
    # Affiliate Terms URLs
    path('affiliate/terms/', AffiliateTermsView.as_view(), name='affiliate-terms'),
    path('affiliate/terms/accept/', AcceptAffiliateTermsView.as_view(), name='accept-affiliate-terms'),
    path('affiliate/terms/status/', AffiliateTermsAcceptanceView.as_view(), name='affiliate-terms-status'),
    # Fraud Detection URLs
    path('fraud/summary/', fraud_detection_summary, name='fraud-detection-summary'),
    path('fraud/run/', run_fraud_detection, name='run-fraud-detection'),
    path('fraud/flags/', fraud_flags_list, name='fraud-flags-list'),
    path('fraud/flags/<int:flag_id>/', update_fraud_flag, name='update-fraud-flag'),
    path('fraud/rules/', fraud_rules_list, name='fraud-rules-list'),
    path('fraud/rules/create/', create_fraud_rule, name='create-fraud-rule'),
    path('fraud/rules/<int:rule_id>/', update_fraud_rule, name='update-fraud-rule'),
    
    # Payout Settings URLs
    path('payout-settings/methods/', payout_settings_methods, name='payout-settings-methods'),
    path('payout-settings/methods/add/', add_payout_method, name='add-payout-method'),
    path('payout-settings/methods/remove/<str:method_id>/', remove_payout_method, name='remove-payout-method'),
    path('payout-settings/methods/set-default/<str:method_id>/', set_default_payout_method, name='set-default-payout-method'),
]
