# orders/admin.py

from django.contrib import admin
from django.urls import NoReverseMatch, reverse
from django.utils.html import format_html
from django.db.models import Sum, Count
from django.utils import timezone
from datetime import timedelta
from .models import Order, OrderItem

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

from import_export.admin import ImportExportModelAdmin

@admin.register(Order)
class OrderAdmin(ImportExportModelAdmin, admin.ModelAdmin):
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

# Affiliate admin classes moved to 'affiliates' app
