
# orders/serializers.py

from rest_framework import serializers
from .models import (
    Order, OrderItem, AffiliateReferral, AffiliatePayoutRequest, 
    AffiliateTerms, AffiliateTermsAcceptance, AffiliateFraudFlag, AffiliateFraudRule
)
# Assuming Product model is in 'products' app and User model has relevant fields
from products.models import Product
# Use the existing UserSerializer for customer info
from users.serializers import UserSerializer
import re
from decimal import Decimal # Import Decimal
from django.utils import timezone # Import timezone for days_since_created

# --- Product Serializer (Used within OrderItem) ---
# Keep this as is, assuming it provides basic product info needed in order items
class OrderItemProductSerializer(serializers.ModelSerializer):
    
    class Meta:
        model = Product
        fields = ('id', 'title', 'price', 'current_price', 'sku') # Include current_price for display
        read_only_fields = fields

# --- OrderItem Serializer (Used within Order) ---
# Keep this mostly as is, it's primarily read-only within an Order context
class OrderItemSerializer(serializers.ModelSerializer):
    product = OrderItemProductSerializer(read_only=True)
    # Remove product_id write field, as admins won't add items this way
    # product_id = serializers.PrimaryKeyRelatedField(
    #     queryset=Product.objects.all(), source='product', write_only=True
    # )
    item_total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True, source='get_item_total')

    class Meta:
        model = OrderItem
        # Added product SKU via the nested serializer
        fields = ('id', 'product', 'quantity', 'price', 'product_title', 'item_total')
        read_only_fields = fields # All fields are read-only when nested in Order

# --- RENAMED: Customer Order Serializer ---
# Renamed from OrderSerializer for clarity
class CustomerOrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    user = UserSerializer(read_only=True) # Display user details
    total_amount = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    # Status is read-only for customers viewing their orders
    status = serializers.CharField(read_only=True)
    payment_method = serializers.CharField(read_only=True)
    phone_number = serializers.CharField(read_only=True)

    class Meta:
        model = Order
        fields = (
            'id', 'user', 'items', 'total_amount', 'status', 'payment_method',
            'shipping_address', 'billing_address', 'phone_number',
            'stripe_payment_intent_id', 'created_at', 'updated_at',
        )
        # All fields are read-only for customer view
        read_only_fields = fields

# --- Checkout/Create Serializers (Keep as is) ---
class CheckoutItemSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1)
    price = serializers.DecimalField(max_digits=10, decimal_places=2, required=False)  # Price from cart (includes sale prices)

class CreateOrderSerializer(serializers.Serializer):
    # ... (keep as is) ...
    payment_method = serializers.ChoiceField(choices=Order.PaymentMethodChoices.choices)
    items = CheckoutItemSerializer(many=True, min_length=1)
    shipping_address = serializers.CharField(max_length=500, required=True, allow_blank=False)
    billing_address = serializers.CharField(max_length=500, required=False, allow_blank=True, allow_null=True)
    phone_number = serializers.CharField(
        max_length=20, required=True, allow_blank=False,
        error_messages={'required': 'Phone number is required.', 'blank': 'Phone number cannot be blank.'}
    )
    coupon_code = serializers.CharField(max_length=20, required=False, allow_blank=True, allow_null=True)
    # ... (keep validation methods) ...
    def validate_phone_number(self, value):
        # ... (keep as is) ...
        cleaned_value = value.strip()
        if not cleaned_value:
             raise serializers.ValidationError("Phone number cannot be empty.")
        phone_regex = r'^[+]?[(]?[0-9]{1,4}[)]?[-\s\./0-9]*$'
        if not re.match(phone_regex, cleaned_value):
            raise serializers.ValidationError("Invalid phone number format.")
        return cleaned_value # Return cleaned value

    def validate_items(self, items):
        # ... (keep as is) ...
        if not items:
            raise serializers.ValidationError("Cart cannot be empty.")
        return items

# --- Vendor Serializers (Keep as is) ---
class VendorOrderItemSerializer(serializers.ModelSerializer):
    # ... (keep as is) ...
    item_total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True, source='get_item_total')
    product_sku = serializers.CharField(source='product.sku', read_only=True, allow_null=True)
    product_image_url = serializers.URLField(source='product.get_primary_image_url', read_only=True, allow_null=True)

    class Meta:
        model = OrderItem
        fields = (
            'id',
            'product_title',
            'product_sku',
            'product_image_url',
            'quantity',
            'price',
            'item_total',
        )
        read_only_fields = fields

class VendorOrderSerializer(serializers.ModelSerializer):
    # ... (keep as is) ...
    items = VendorOrderItemSerializer(many=True, read_only=True)
    vendor_total_amount = serializers.SerializerMethodField()
    customer_id = serializers.IntegerField(source='user.id', read_only=True, allow_null=True)
    customer_name = serializers.CharField(source='user.get_full_name', read_only=True, allow_null=True)

    class Meta:
        model = Order
        fields = (
            'id',
            'created_at',
            'status',
            'shipping_address',
            'phone_number',
            'payment_method',
            'customer_id',
            'customer_name',
            'items',
            'vendor_total_amount',
        )
        read_only_fields = fields

    def get_vendor_total_amount(self, obj):
        # ... (implementation remains the same) ...
        total = Decimal('0.00')
        # Ensure items are filtered for the vendor if called outside the VendorOrderListView context
        # This might require passing vendor context if used elsewhere.
        # For now, assume it's used with prefiltered items.
        for item in obj.items.all():
            total += item.get_item_total()
        return total


# --- *** NEW: Admin Order Serializer *** ---
class AdminOrderSerializer(serializers.ModelSerializer):
    """Serializer for Admin viewing and updating Orders."""
    # Nest user details (read-only)
    user = UserSerializer(read_only=True)
    # Nest order items (read-only) - uses the general OrderItemSerializer
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            'id',
            'user', # Nested user details
            'items', # Nested item details
            'total_amount',
            'status', # <<< Updatable by Admin
            'shipping_address', # <<< Potentially updatable by Admin
            'billing_address', # Usually read-only after creation
            'phone_number', # Usually read-only after creation
            'payment_method', # Read-only
            # 'payment_status', # Add if you have a separate payment_status field
            'stripe_payment_intent_id', # Read-only
            'created_at',
            'updated_at',
        ]
        # Define fields that Admins CANNOT update directly
        read_only_fields = [
            'id',
            'user',
            'items',
            'total_amount',
            'billing_address',
            'phone_number',
            'payment_method',
            'stripe_payment_intent_id',
            'created_at',
            'updated_at',
        ]
        # Fields NOT in read_only_fields (like 'status', 'shipping_address') are updatable via PUT/PATCH

    def validate_status(self, value):
        """Optional: Add validation for allowed status transitions."""
        allowed_statuses = [choice[0] for choice in Order.StatusChoices.choices]
        if value not in allowed_statuses:
            raise serializers.ValidationError(f"Invalid status '{value}'. Allowed statuses are: {', '.join(allowed_statuses)}")

        # --- Improvement: Add transition logic (Example) ---
        if self.instance: # Only check transitions on updates (instance exists)
            current_status = self.instance.status
            # Prevent reverting from a final state
            if current_status in [Order.StatusChoices.DELIVERED, Order.StatusChoices.CANCELLED, Order.StatusChoices.FAILED]:
                 if value != current_status:
                      raise serializers.ValidationError(f"Cannot change status from '{current_status}' to '{value}'.")
            # Example: Prevent skipping 'SHIPPED' to go directly to 'DELIVERED' from 'PROCESSING' for non-COD orders
            if self.instance.payment_method != Order.PaymentMethodChoices.CASH_ON_DELIVERY and current_status == Order.StatusChoices.PROCESSING and value == Order.StatusChoices.DELIVERED:
                raise serializers.ValidationError("Order must be marked as 'SHIPPED' before 'DELIVERED'.")
            # --- ENFORCE: Cannot mark as DELIVERED unless already PAID (except COD) ---
            if value == Order.StatusChoices.DELIVERED:
                if self.instance.payment_method != Order.PaymentMethodChoices.CASH_ON_DELIVERY and current_status != Order.StatusChoices.PAID:
                    raise serializers.ValidationError("Order must be marked as 'PAID' before it can be marked as 'DELIVERED'.")
        # --- End Improvement ---

        return value

class AffiliatePayoutRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = AffiliatePayoutRequest
        fields = ['id', 'affiliate', 'amount', 'payment_method', 'payment_details', 'status', 'notes', 'created_at', 'updated_at']
        read_only_fields = ['id', 'affiliate', 'status', 'created_at', 'updated_at']

    def validate_amount(self, value):
        if value < 50:
            raise serializers.ValidationError("Minimum payout amount is $50.")
        return value

    def validate_payment_details(self, value):
        if not value or value.strip() == '':
            raise serializers.ValidationError("Payment details are required.")
        return value

    def create(self, validated_data):
        # Set the affiliate to the current user
        validated_data['affiliate'] = self.context['request'].user
        return super().create(validated_data)


class AffiliatePayoutRequestListSerializer(serializers.ModelSerializer):
    affiliate_username = serializers.CharField(source='affiliate.username', read_only=True)
    payment_method_display = serializers.CharField(source='get_payment_method_display', read_only=True)
    
    class Meta:
        model = AffiliatePayoutRequest
        fields = ['id', 'affiliate_username', 'amount', 'payment_method', 'payment_method_display', 'payment_details', 'status', 'notes', 'created_at', 'updated_at']
        read_only_fields = ['id', 'affiliate_username', 'amount', 'payment_method', 'payment_method_display', 'payment_details', 'status', 'notes', 'created_at', 'updated_at']


class AffiliateTermsSerializer(serializers.ModelSerializer):
    class Meta:
        model = AffiliateTerms
        fields = ['id', 'version', 'title', 'content', 'is_active', 'effective_date', 'created_at']
        read_only_fields = ['created_at']


class AffiliateTermsAcceptanceSerializer(serializers.ModelSerializer):
    affiliate = serializers.ReadOnlyField(source='affiliate.username')
    terms_title = serializers.ReadOnlyField(source='terms_version')
    
    class Meta:
        model = AffiliateTermsAcceptance
        fields = ['id', 'affiliate', 'terms_version', 'terms_title', 'accepted_at', 'ip_address']
        read_only_fields = ['affiliate', 'accepted_at', 'ip_address']


class AcceptTermsSerializer(serializers.Serializer):
    terms_version = serializers.CharField(max_length=50)
    accepted = serializers.BooleanField()
    
    def validate_accepted(self, value):
        if not value:
            raise serializers.ValidationError("You must accept the terms to continue.")
        return value


class AffiliateFraudFlagSerializer(serializers.ModelSerializer):
    affiliate_username = serializers.CharField(source='affiliate.username', read_only=True)
    affiliate_email = serializers.CharField(source='affiliate.email', read_only=True)
    resolved_by_username = serializers.CharField(source='resolved_by.username', read_only=True)
    flag_type_display = serializers.CharField(source='get_flag_type_display', read_only=True)
    severity_display = serializers.CharField(source='get_severity_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    days_since_created = serializers.SerializerMethodField()
    
    class Meta:
        model = AffiliateFraudFlag
        fields = [
            'id', 'affiliate', 'affiliate_username', 'affiliate_email',
            'flag_type', 'flag_type_display', 'severity', 'severity_display',
            'status', 'status_display', 'description', 'evidence',
            'ip_address', 'user_agent', 'admin_notes', 'created_at',
            'updated_at', 'resolved_at', 'resolved_by', 'resolved_by_username',
            'days_since_created'
        ]
        read_only_fields = [
            'affiliate', 'flag_type', 'severity', 'description', 'evidence',
            'ip_address', 'user_agent', 'created_at', 'updated_at'
        ]
    
    def get_days_since_created(self, obj):
        if obj.created_at:
            return (timezone.now() - obj.created_at).days
        return None


class AffiliateFraudRuleSerializer(serializers.ModelSerializer):
    rule_type_display = serializers.CharField(source='get_rule_type_display', read_only=True)
    severity_display = serializers.CharField(source='get_severity_display', read_only=True)
    
    class Meta:
        model = AffiliateFraudRule
        fields = [
            'id', 'name', 'rule_type', 'rule_type_display', 'description',
            'is_active', 'parameters', 'severity', 'severity_display',
            'created_at', 'updated_at'
        ]
