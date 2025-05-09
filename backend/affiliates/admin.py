# affiliates/admin.py
from django.contrib import admin
from .models import AffiliateReferral

@admin.register(AffiliateReferral)
class AffiliateReferralAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'affiliate',
        'referred_user',
        'order_link', # Use a custom method to link to the order
        'status',
        'commission_amount',
        'created_at',
    )
    list_filter = ('status', 'created_at', 'affiliate')
    search_fields = ('affiliate__username', 'referred_user__username', 'order__id')
    readonly_fields = ('created_at', 'updated_at', 'commission_amount') # Commission might be editable via admin actions later
    list_per_page = 25

    def order_link(self, obj):
        # Optional: Add a link to the related order in the admin if you have order admin setup
        if obj.order:
            from django.urls import reverse
            from django.utils.html import format_html
            # Assumes your order admin change view is named 'admin:orders_order_change'
            try:
                url = reverse('admin:orders_order_change', args=[obj.order.pk])
                return format_html('<a href="{}">Order #{}</a>', url, obj.order.pk)
            except: # Handle cases where order admin might not be registered or URL name is different
                 return f"Order #{obj.order.pk}"
        return "N/A"
    order_link.short_description = 'Order'