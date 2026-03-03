from django.urls import path
from .views import (
    AffiliateApplicationView,
    get_affiliate_status,
    AffiliatePayoutRequestView,
    AffiliateBalanceView,
    AffiliateDashboardView,
    AffiliateReportsView,
    AffiliateTermsView,
    AcceptAffiliateTermsView,
    AffiliateTermsAcceptanceView,
    fraud_detection_summary, run_fraud_detection, fraud_flags_list,
    update_fraud_flag, fraud_rules_list, create_fraud_rule, update_fraud_rule,
    payout_settings_methods, add_payout_method, remove_payout_method, set_default_payout_method
)

urlpatterns = [
    # Root endpoint - redirect to dashboard
    path('', AffiliateDashboardView.as_view(), name='affiliate-root'),
    
    # Application URLs
    path('application/', AffiliateApplicationView.as_view(), name='affiliate-application'),
    path('status/', get_affiliate_status, name='affiliate-status'),
    
    path('payout-requests/', AffiliatePayoutRequestView.as_view(), name='affiliate-payout-requests'),
    path('balance/', AffiliateBalanceView.as_view(), name='affiliate-balance'),
    path('dashboard/', AffiliateDashboardView.as_view(), name='affiliate-dashboard'),
    path('reports/', AffiliateReportsView.as_view(), name='affiliate-reports'),
    
    # Affiliate Terms URLs
    path('terms/', AffiliateTermsView.as_view(), name='affiliate-terms'),
    path('terms/accept/', AcceptAffiliateTermsView.as_view(), name='accept-affiliate-terms'),
    path('terms/status/', AffiliateTermsAcceptanceView.as_view(), name='affiliate-terms-status'),
    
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
