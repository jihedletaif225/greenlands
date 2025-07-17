# orders/admin.py

from django.contrib import admin
from django.urls import NoReverseMatch, reverse
from django.utils.html import format_html
from django.db.models import Sum, Count
from django.utils import timezone
from datetime import timedelta
from .models import (
    Order, OrderItem, AffiliateReferral, AffiliatePayoutRequest, 
    AffiliateTerms, AffiliateTermsAcceptance, AffiliateFraudFlag, AffiliateFraudRule
)
from .services import FraudDetectionService

class OrderItemInline(admin.TabularInline): # Or admin.StackedInline
    model = OrderItem
    # Fields to display inline (adjust as needed)
    fields = ('product', 'quantity', 'price', 'product_title')
    readonly_fields = ('product', 'price', 'product_title') # Make these read-only in the inline view
    extra = 0 # Don't show extra blank forms
    can_delete = False # Usually don't allow deleting items from a placed order via admin inline

    def has_add_permission(self, request, obj=None):
        # Prevent adding new items to an existing order via admin inline
        return False

@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    inlines = [OrderItemInline]
    list_display = (
        'id',
        'user_link', # Use custom method for link
        'referred_by_link', # Show the affiliate who referred the order
        'status',
        'payment_method', # Added payment_method
        'phone_number',
        'total_amount',
        'created_at',
        'stripe_payment_intent_id' # Optional: show stripe ID
    )
    list_filter = ('status', 'payment_method', 'created_at')
    search_fields = ('id', 'user__username', 'user__email', 'phone_number', 'stripe_payment_intent_id', 'referred_by__username')
    # Make fields read-only that shouldn't be edited directly
    readonly_fields = (
        'id',
        'user',
        'referred_by',
        'total_amount',
        'stripe_payment_intent_id',
        'created_at',
        'updated_at'
    )
    # Control fields shown in the detail view form
    fieldsets = (
    (None, {
        'fields': ('id', 'user', 'referred_by', 'status', 'payment_method')
    }),
    ('Contact & Address', {
        'fields': ('phone_number', 'shipping_address', 'billing_address')
    }),
    ('Amount & Payment', {
        'fields': ('total_amount', 'stripe_payment_intent_id')
    }),
    ('Timestamps', {
        'fields': ('created_at', 'updated_at')
    }),
)


    # Add a link to the user admin page
    def user_link(self, obj):
        
        if obj.user:
            link = reverse("admin:users_user_change", args=[obj.user.id]) # Adjust 'users_user_change' if your app/model name differs
            return format_html('<a href="{}">{}</a>', link, obj.user.get_username())
        return "Guest"
    user_link.short_description = 'User'

    def referred_by_link(self, obj):
        if obj.referred_by:
          
           
            link = reverse("admin:users_user_change", args=[obj.referred_by.id])
            return format_html('<a href="{}">{}</a>', link, obj.referred_by.get_username())
        return "N/A"
    referred_by_link.short_description = 'Referred By'

    # Prevent editing certain fields based on status (optional advanced)
    # def get_readonly_fields(self, request, obj=None):
    #     if obj and obj.status not in [Order.StatusChoices.PENDING, Order.StatusChoices.FAILED]:
    #         # Make more fields read-only once order is processing/paid/shipped etc.
    #         return self.readonly_fields + ('status', 'payment_method', 'shipping_address', 'billing_address')
    #     return self.readonly_fields

    # Optional: Add admin actions here later to update status for COD/Check
    # actions = ['mark_as_processing', 'mark_as_shipped']

    # def mark_as_processing(self, request, queryset):
    #     queryset.update(status=Order.StatusChoices.PROCESSING)
    # mark_as_processing.short_description = "Mark selected orders as Processing"

    # def mark_as_shipped(self, request, queryset):
    #     queryset.update(status=Order.StatusChoices.SHIPPED)
    # mark_as_shipped.short_description = "Mark selected orders as Shipped"


# Optionally register OrderItem if you want a separate admin view for it
# @admin.register(OrderItem)
# class OrderItemAdmin(admin.ModelAdmin):
#     list_display = ('id', 'order', 'product', 'quantity', 'price')
#     search_fields = ('order__id', 'product__title', 'product_title')

@admin.register(AffiliateReferral)
class AffiliateReferralAdmin(admin.ModelAdmin):
    list_display = (
        'id', 
        'affiliate_link', 
        'referred_user_link', 
        'order_link', 
        'commission_amount', 
        'status', 
        'created_at',
        'days_since_created'
    )
    list_filter = (
        'status', 
        'created_at',
        ('affiliate', admin.RelatedOnlyFieldListFilter),
    )
    search_fields = ('affiliate__username', 'affiliate__email', 'referred_user__username', 'referred_user__email', 'order__id')
    actions = [
        'mark_as_approved', 
        'mark_as_paid', 
        'mark_as_cancelled',
        'approve_high_value_commissions',
        'reject_low_value_commissions'
    ]
    readonly_fields = (
        'commission_amount', 
        'affiliate', 
        'referred_user', 
        'order', 
        'created_at', 
        'updated_at'
    )
    list_per_page = 50
    date_hierarchy = 'created_at'
    
    fieldsets = (
        ('Referral Information', {
            'fields': ('affiliate', 'referred_user', 'order', 'commission_amount')
        }),
        ('Status Management', {
            'fields': ('status',),
            'description': 'Manage the commission approval status. Only COMPLETED referrals can be approved.'
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    def affiliate_link(self, obj):
        if obj.affiliate:
            try:
                url = reverse('admin:users_user_change', args=[obj.affiliate.pk])
                return format_html('<a href="{}">{}</a>', url, obj.affiliate.username)
            except NoReverseMatch:
                return obj.affiliate.username
        return "N/A"
    affiliate_link.short_description = 'Affiliate'
    affiliate_link.admin_order_field = 'affiliate__username'

    def referred_user_link(self, obj):
        if obj.referred_user:
            try:
                url = reverse('admin:users_user_change', args=[obj.referred_user.pk])
                return format_html('<a href="{}">{}</a>', url, obj.referred_user.username)
            except NoReverseMatch:
                return obj.referred_user.username
        return "Guest"
    referred_user_link.short_description = 'Referred User'
    referred_user_link.admin_order_field = 'referred_user__username'

    def order_link(self, obj):
        if obj.order:
            try:
                url = reverse('admin:orders_order_change', args=[obj.order.pk])
                return format_html('<a href="{}">Order #{}</a>', url, obj.order.pk)
            except NoReverseMatch:
                return f"Order #{obj.order.pk}"
        return "N/A"
    order_link.short_description = 'Order'

    def days_since_created(self, obj):
        if obj.created_at:
            days = (timezone.now() - obj.created_at).days
            return f"{days} days"
        return "N/A"
    days_since_created.short_description = 'Age'
    days_since_created.admin_order_field = 'created_at'

    def mark_as_approved(self, request, queryset):
        # Only approve COMPLETED referrals
        eligible = queryset.filter(status=AffiliateReferral.ReferralStatus.COMPLETED)
        updated = eligible.update(status=AffiliateReferral.ReferralStatus.APPROVED)
        skipped = queryset.count() - updated
        
        message = f"{updated} referral(s) marked as APPROVED."
        if skipped > 0:
            message += f" {skipped} referral(s) skipped (not in COMPLETED status)."
        
        self.message_user(request, message)
    mark_as_approved.short_description = "Approve selected COMPLETED referrals"

    def mark_as_paid(self, request, queryset):
        # Only pay APPROVED referrals
        eligible = queryset.filter(status=AffiliateReferral.ReferralStatus.APPROVED)
        updated = eligible.update(status=AffiliateReferral.ReferralStatus.PAID)
        skipped = queryset.count() - updated
        
        message = f"{updated} referral(s) marked as PAID."
        if skipped > 0:
            message += f" {skipped} referral(s) skipped (not in APPROVED status)."
        
        self.message_user(request, message)
    mark_as_paid.short_description = "Mark selected APPROVED referrals as PAID"

    def mark_as_cancelled(self, request, queryset):
        # Can cancel any status except PAID
        eligible = queryset.exclude(status=AffiliateReferral.ReferralStatus.PAID)
        updated = eligible.update(status=AffiliateReferral.ReferralStatus.CANCELLED)
        skipped = queryset.count() - updated
        
        message = f"{updated} referral(s) marked as CANCELLED."
        if skipped > 0:
            message += f" {skipped} referral(s) skipped (already PAID)."
        
        self.message_user(request, message)
    mark_as_cancelled.short_description = "Cancel selected referrals"

    def approve_high_value_commissions(self, request, queryset):
        # Auto-approve high-value commissions (e.g., > $100)
        eligible = queryset.filter(
            status=AffiliateReferral.ReferralStatus.COMPLETED,
            commission_amount__gte=100
        )
        updated = eligible.update(status=AffiliateReferral.ReferralStatus.APPROVED)
        self.message_user(request, f"{updated} high-value referral(s) (≥$100) auto-approved.")
    approve_high_value_commissions.short_description = "Auto-approve high-value referrals (≥$100)"

    def reject_low_value_commissions(self, request, queryset):
        # Reject very low-value commissions (e.g., < $5)
        eligible = queryset.filter(
            status__in=[AffiliateReferral.ReferralStatus.COMPLETED, AffiliateReferral.ReferralStatus.PENDING],
            commission_amount__lt=5
        )
        updated = eligible.update(status=AffiliateReferral.ReferralStatus.CANCELLED)
        self.message_user(request, f"{updated} low-value referral(s) (<$5) rejected.")
    reject_low_value_commissions.short_description = "Reject low-value referrals (<$5)"

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        return qs.select_related('affiliate', 'referred_user', 'order')

    def changelist_view(self, request, extra_context=None):
        # Add summary statistics to the changelist view
        response = super().changelist_view(request, extra_context=extra_context)
        
        try:
            qs = response.context_data['cl'].queryset
        except (AttributeError, KeyError):
            return response

        # Calculate summary statistics
        stats = {
            'total_commissions': qs.aggregate(total=Sum('commission_amount'))['total'] or 0,
            'pending_commissions': qs.filter(status=AffiliateReferral.ReferralStatus.COMPLETED).aggregate(total=Sum('commission_amount'))['total'] or 0,
            'approved_commissions': qs.filter(status=AffiliateReferral.ReferralStatus.APPROVED).aggregate(total=Sum('commission_amount'))['total'] or 0,
            'paid_commissions': qs.filter(status=AffiliateReferral.ReferralStatus.PAID).aggregate(total=Sum('commission_amount'))['total'] or 0,
            'total_count': qs.count(),
            'pending_count': qs.filter(status=AffiliateReferral.ReferralStatus.COMPLETED).count(),
            'approved_count': qs.filter(status=AffiliateReferral.ReferralStatus.APPROVED).count(),
            'paid_count': qs.filter(status=AffiliateReferral.ReferralStatus.PAID).count(),
        }

        response.context_data['commission_stats'] = stats
        return response

@admin.register(AffiliatePayoutRequest)
class AffiliatePayoutRequestAdmin(admin.ModelAdmin):
    list_display = [
        'affiliate_link', 
        'amount', 
        'payment_method', 
        'status', 
        'created_at',
        'days_since_created'
    ]
    list_filter = [
        'status', 
        'payment_method', 
        'created_at',
        ('affiliate', admin.RelatedOnlyFieldListFilter),
    ]
    search_fields = ['affiliate__username', 'affiliate__email', 'payment_details']
    readonly_fields = ['affiliate', 'amount', 'payment_method', 'payment_details', 'created_at', 'updated_at']
    ordering = ['-created_at']
    list_per_page = 50
    date_hierarchy = 'created_at'
    
    fieldsets = (
        ('Request Information', {
            'fields': ('affiliate', 'amount', 'status', 'created_at', 'updated_at')
        }),
        ('Payment Details', {
            'fields': ('payment_method', 'payment_details'),
            'description': 'Payment information provided by the affiliate for manual transfer.'
        }),
        ('Admin Notes', {
            'fields': ('notes',),
            'description': 'Add notes for approval/rejection reasons or payment confirmation.'
        }),
    )

    def affiliate_link(self, obj):
        if obj.affiliate:
            try:
                url = reverse('admin:users_user_change', args=[obj.affiliate.pk])
                return format_html('<a href="{}">{}</a>', url, obj.affiliate.username)
            except NoReverseMatch:
                return obj.affiliate.username
        return "N/A"
    affiliate_link.short_description = 'Affiliate'
    affiliate_link.admin_order_field = 'affiliate__username'

    def days_since_created(self, obj):
        if obj.created_at:
            days = (timezone.now() - obj.created_at).days
            return f"{days} days"
        return "N/A"
    days_since_created.short_description = 'Age'
    days_since_created.admin_order_field = 'created_at'

    def has_add_permission(self, request):
        return False  # Only allow creation through API

    def has_delete_permission(self, request, obj=None):
        return request.user.is_superuser

    actions = [
        'approve_payout', 
        'mark_as_paid', 
        'reject_payout',
        'approve_high_value_payouts',
        'reject_old_pending_requests'
    ]

    def approve_payout(self, request, queryset):
        updated = queryset.filter(status=AffiliatePayoutRequest.PayoutStatus.PENDING).update(
            status=AffiliatePayoutRequest.PayoutStatus.APPROVED
        )
        skipped = queryset.count() - updated
        message = f'{updated} payout request(s) approved.'
        if skipped > 0:
            message += f' {skipped} request(s) skipped (not in PENDING status).'
        self.message_user(request, message)
    approve_payout.short_description = "Approve selected PENDING payout requests"

    def mark_as_paid(self, request, queryset):
        updated = queryset.filter(status=AffiliatePayoutRequest.PayoutStatus.APPROVED).update(
            status=AffiliatePayoutRequest.PayoutStatus.PAID
        )
        
        # Update commission status for paid payouts
        for payout_request in queryset.filter(status=AffiliatePayoutRequest.PayoutStatus.PAID):
            # Find the affiliate's approved referrals and mark them as PAID
            from .models import AffiliateReferral
            AffiliateReferral.objects.filter(
                affiliate=payout_request.affiliate,
                status=AffiliateReferral.ReferralStatus.APPROVED
            ).update(status=AffiliateReferral.ReferralStatus.PAID)
        
        skipped = queryset.count() - updated
        message = f'{updated} payout request(s) marked as paid and commissions updated.'
        if skipped > 0:
            message += f' {skipped} request(s) skipped (not in APPROVED status).'
        self.message_user(request, message)
    mark_as_paid.short_description = "Mark selected APPROVED payouts as paid"

    def reject_payout(self, request, queryset):
        updated = queryset.filter(status__in=[
            AffiliatePayoutRequest.PayoutStatus.PENDING,
            AffiliatePayoutRequest.PayoutStatus.APPROVED
        ]).update(status=AffiliatePayoutRequest.PayoutStatus.REJECTED)
        skipped = queryset.count() - updated
        message = f'{updated} payout request(s) rejected.'
        if skipped > 0:
            message += f' {skipped} request(s) skipped (already PAID or REJECTED).'
        self.message_user(request, message)
    reject_payout.short_description = "Reject selected payout requests"

    def approve_high_value_payouts(self, request, queryset):
        # Auto-approve high-value payouts (e.g., > $200)
        eligible = queryset.filter(
            status=AffiliatePayoutRequest.PayoutStatus.PENDING,
            amount__gte=200
        )
        updated = eligible.update(status=AffiliatePayoutRequest.PayoutStatus.APPROVED)
        self.message_user(request, f'{updated} high-value payout request(s) (≥$200) auto-approved.')
    approve_high_value_payouts.short_description = "Auto-approve high-value payouts (≥$200)"

    def reject_old_pending_requests(self, request, queryset):
        # Reject very old pending requests (e.g., > 30 days)
        cutoff_date = timezone.now() - timedelta(days=30)
        eligible = queryset.filter(
            status=AffiliatePayoutRequest.PayoutStatus.PENDING,
            created_at__lt=cutoff_date
        )
        updated = eligible.update(status=AffiliatePayoutRequest.PayoutStatus.REJECTED)
        self.message_user(request, f'{updated} old pending payout request(s) (>30 days) rejected.')
    reject_old_pending_requests.short_description = "Reject old pending payouts (>30 days)"

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        return qs.select_related('affiliate')

    def changelist_view(self, request, extra_context=None):
        # Add summary statistics to the changelist view
        response = super().changelist_view(request, extra_context=extra_context)
        
        try:
            qs = response.context_data['cl'].queryset
        except (AttributeError, KeyError):
            return response

        # Calculate summary statistics
        stats = {
            'total_amount': qs.aggregate(total=Sum('amount'))['total'] or 0,
            'pending_amount': qs.filter(status=AffiliatePayoutRequest.PayoutStatus.PENDING).aggregate(total=Sum('amount'))['total'] or 0,
            'approved_amount': qs.filter(status=AffiliatePayoutRequest.PayoutStatus.APPROVED).aggregate(total=Sum('amount'))['total'] or 0,
            'paid_amount': qs.filter(status=AffiliatePayoutRequest.PayoutStatus.PAID).aggregate(total=Sum('amount'))['total'] or 0,
            'total_count': qs.count(),
            'pending_count': qs.filter(status=AffiliatePayoutRequest.PayoutStatus.PENDING).count(),
            'approved_count': qs.filter(status=AffiliatePayoutRequest.PayoutStatus.APPROVED).count(),
            'paid_count': qs.filter(status=AffiliatePayoutRequest.PayoutStatus.PAID).count(),
        }

        response.context_data['payout_stats'] = stats
        return response

@admin.register(AffiliateTerms)
class AffiliateTermsAdmin(admin.ModelAdmin):
    list_display = ['version', 'title', 'is_active', 'effective_date', 'created_at']
    list_filter = ['is_active', 'effective_date', 'created_at']
    search_fields = ['version', 'title', 'content']
    readonly_fields = ['created_at', 'updated_at']
    ordering = ['-effective_date', '-version']
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('version', 'title', 'is_active')
        }),
        ('Content', {
            'fields': ('content',),
            'description': 'Enter the full terms and conditions. HTML is supported for formatting.'
        }),
        ('Timing', {
            'fields': ('effective_date',),
            'description': 'Date when these terms become effective for new affiliates.'
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    def save_model(self, request, obj, form, change):
        # If making this version active, deactivate others
        if obj.is_active:
            AffiliateTerms.objects.exclude(pk=obj.pk).update(is_active=False)
        super().save_model(request, obj, form, change)

    actions = ['activate_version', 'deactivate_version']

    def activate_version(self, request, queryset):
        # Deactivate all versions first
        AffiliateTerms.objects.update(is_active=False)
        # Activate selected versions
        updated = queryset.update(is_active=True)
        self.message_user(request, f'{updated} terms version(s) activated.')
    activate_version.short_description = "Activate selected terms versions"

    def deactivate_version(self, request, queryset):
        updated = queryset.update(is_active=False)
        self.message_user(request, f'{updated} terms version(s) deactivated.')
    deactivate_version.short_description = "Deactivate selected terms versions"


@admin.register(AffiliateTermsAcceptance)
class AffiliateTermsAcceptanceAdmin(admin.ModelAdmin):
    list_display = ['affiliate_link', 'terms_version', 'accepted_at', 'ip_address']
    list_filter = ['terms_version', 'accepted_at']
    search_fields = ['affiliate__username', 'affiliate__email', 'terms_version']
    readonly_fields = ['affiliate', 'terms_version', 'accepted_at', 'ip_address', 'user_agent']
    ordering = ['-accepted_at']
    
    fieldsets = (
        ('Acceptance Information', {
            'fields': ('affiliate', 'terms_version', 'accepted_at')
        }),
        ('Technical Details', {
            'fields': ('ip_address', 'user_agent'),
            'classes': ('collapse',)
        }),
    )

    def affiliate_link(self, obj):
        if obj.affiliate:
            try:
                url = reverse('admin:users_user_change', args=[obj.affiliate.pk])
                return format_html('<a href="{}">{}</a>', url, obj.affiliate.username)
            except NoReverseMatch:
                return obj.affiliate.username
        return "N/A"
    affiliate_link.short_description = 'Affiliate'
    affiliate_link.admin_order_field = 'affiliate__username'

    def has_add_permission(self, request):
        return False  # Only allow creation through API

    def has_delete_permission(self, request, obj=None):
        return request.user.is_superuser  # Only superusers can delete acceptance records


@admin.register(AffiliateFraudFlag)
class AffiliateFraudFlagAdmin(admin.ModelAdmin):
    list_display = [
        'affiliate_link', 
        'flag_type', 
        'severity', 
        'status', 
        'created_at',
        'days_since_created'
    ]
    list_filter = [
        'flag_type', 
        'severity', 
        'status', 
        'created_at',
        ('affiliate', admin.RelatedOnlyFieldListFilter),
    ]
    search_fields = [
        'affiliate__username', 
        'affiliate__email', 
        'description', 
        'ip_address'
    ]
    readonly_fields = [
        'affiliate', 'flag_type', 'severity', 'description', 
        'evidence', 'ip_address', 'user_agent', 'created_at', 'updated_at'
    ]
    ordering = ['-created_at']
    list_per_page = 50
    date_hierarchy = 'created_at'
    
    fieldsets = (
        ('Flag Information', {
            'fields': ('affiliate', 'flag_type', 'severity', 'status', 'description')
        }),
        ('Evidence', {
            'fields': ('evidence', 'ip_address', 'user_agent'),
            'classes': ('collapse',)
        }),
        ('Investigation', {
            'fields': ('admin_notes', 'resolved_by', 'resolved_at'),
            'description': 'Add investigation notes and resolution details.'
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    def affiliate_link(self, obj):
        if obj.affiliate:
            try:
                url = reverse('admin:users_user_change', args=[obj.affiliate.pk])
                return format_html('<a href="{}">{}</a>', url, obj.affiliate.username)
            except NoReverseMatch:
                return obj.affiliate.username
        return "N/A"
    affiliate_link.short_description = 'Affiliate'
    affiliate_link.admin_order_field = 'affiliate__username'

    def days_since_created(self, obj):
        if obj.created_at:
            days = (timezone.now() - obj.created_at).days
            return f"{days} days"
        return "N/A"
    days_since_created.short_description = 'Age'
    days_since_created.admin_order_field = 'created_at'

    actions = [
        'mark_as_investigating',
        'mark_as_resolved',
        'mark_as_confirmed_fraud',
        'mark_as_false_positive',
        'run_fraud_detection'
    ]

    def mark_as_investigating(self, request, queryset):
        updated = queryset.filter(status=AffiliateFraudFlag.Status.PENDING).update(
            status=AffiliateFraudFlag.Status.INVESTIGATING
        )
        self.message_user(request, f'{updated} fraud flag(s) marked as investigating.')
    mark_as_investigating.short_description = "Mark selected flags as investigating"

    def mark_as_resolved(self, request, queryset):
        updated = queryset.filter(
            status__in=[AffiliateFraudFlag.Status.PENDING, AffiliateFraudFlag.Status.INVESTIGATING]
        ).update(
            status=AffiliateFraudFlag.Status.RESOLVED,
            resolved_by=request.user
        )
        self.message_user(request, f'{updated} fraud flag(s) marked as resolved.')
    mark_as_resolved.short_description = "Mark selected flags as resolved"

    def mark_as_confirmed_fraud(self, request, queryset):
        updated = queryset.filter(
            status__in=[AffiliateFraudFlag.Status.PENDING, AffiliateFraudFlag.Status.INVESTIGATING]
        ).update(
            status=AffiliateFraudFlag.Status.CONFIRMED,
            resolved_by=request.user
        )
        self.message_user(request, f'{updated} fraud flag(s) marked as confirmed fraud.')
    mark_as_confirmed_fraud.short_description = "Mark selected flags as confirmed fraud"

    def mark_as_false_positive(self, request, queryset):
        updated = queryset.filter(
            status__in=[AffiliateFraudFlag.Status.PENDING, AffiliateFraudFlag.Status.INVESTIGATING]
        ).update(
            status=AffiliateFraudFlag.Status.FALSE_POSITIVE,
            resolved_by=request.user
        )
        self.message_user(request, f'{updated} fraud flag(s) marked as false positive.')
    mark_as_false_positive.short_description = "Mark selected flags as false positive"

    def run_fraud_detection(self, request, queryset):
        service = FraudDetectionService()
        flags_created = service.run_fraud_detection()
        self.message_user(request, f'Fraud detection completed. {len(flags_created)} new flags created.')
    run_fraud_detection.short_description = "Run fraud detection on all affiliates"

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        return qs.select_related('affiliate', 'resolved_by')

    def changelist_view(self, request, extra_context=None):
        # Add fraud summary statistics to the changelist view
        response = super().changelist_view(request, extra_context=extra_context)
        
        try:
            qs = response.context_data['cl'].queryset
        except (AttributeError, KeyError):
            return response

        # Calculate summary statistics
        service = FraudDetectionService()
        summary = service.get_fraud_summary()
        
        response.context_data['fraud_stats'] = summary
        return response


@admin.register(AffiliateFraudRule)
class AffiliateFraudRuleAdmin(admin.ModelAdmin):
    list_display = ['name', 'rule_type', 'is_active', 'severity', 'created_at']
    list_filter = ['rule_type', 'is_active', 'severity', 'created_at']
    search_fields = ['name', 'description']
    readonly_fields = ['created_at', 'updated_at']
    ordering = ['name']
    
    fieldsets = (
        ('Rule Information', {
            'fields': ('name', 'rule_type', 'description', 'is_active')
        }),
        ('Configuration', {
            'fields': ('severity', 'parameters'),
            'description': 'Configure rule parameters and severity level.'
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    actions = ['activate_rules', 'deactivate_rules']

    def activate_rules(self, request, queryset):
        updated = queryset.update(is_active=True)
        self.message_user(request, f'{updated} fraud rule(s) activated.')
    activate_rules.short_description = "Activate selected fraud rules"

    def deactivate_rules(self, request, queryset):
        updated = queryset.update(is_active=False)
        self.message_user(request, f'{updated} fraud rule(s) deactivated.')
    deactivate_rules.short_description = "Deactivate selected fraud rules"
