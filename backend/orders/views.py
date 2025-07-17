
# orders/views.py

# Standard Library Imports
import logging
from decimal import Decimal
from urllib.parse import urljoin
from datetime import timedelta
import uuid

# Django Imports
from django.db import transaction
from django.conf import settings
from django.http import HttpResponse
from django.db.models import Prefetch, Sum, Q
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.shortcuts import get_object_or_404
from django.conf import settings # Keep this one
from django.utils import timezone
from django.http import Http404
from django.core.paginator import Paginator, PageNotAnInteger, EmptyPage

# Third-Party Imports
import stripe
from rest_framework import status, generics, filters
from rest_framework import serializers as drf_serializers # Alias for clarity with DRF validation errors
from rest_framework.views import APIView
from rest_framework.pagination import PageNumberPagination # Import pagination class
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAdminUser
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth import get_user_model
from .models import AffiliatePayoutRequest
from .serializers import AffiliatePayoutRequestSerializer

User = get_user_model()

# Local Application Imports
from .models import Order, OrderItem, AffiliateReferral, AffiliatePayoutRequest, AffiliateTerms, AffiliateTermsAcceptance
from .serializers import (
    CreateOrderSerializer,
    CustomerOrderSerializer,
    VendorOrderSerializer,
    AdminOrderSerializer,
    AffiliatePayoutRequestSerializer,
    AffiliatePayoutRequestListSerializer,
    AffiliateTermsSerializer,
    AffiliateTermsAcceptanceSerializer,
    AcceptTermsSerializer
)
from products.models import Product
from users.models import User
from users.permissions import IsRole
from .signals import _calculate_per_product_commission # Import the new calculation logic
from products.permissions import IsVendorOrReadOnly # Keep for vendor views
from .services import FraudDetectionService
from .models import AffiliateFraudFlag, AffiliateFraudRule
from .serializers import AffiliateFraudFlagSerializer, AffiliateFraudRuleSerializer

# --- Logger Setup ---
logger = logging.getLogger(__name__)

# --- Constants ---
AFFILIATE_COOKIE_NAME = getattr(settings, 'AFFILIATE_COOKIE_NAME', 'affiliate_ref_code')

# --- Pagination Class ---
class StandardResultsSetPagination(PageNumberPagination):
    page_size = 10 # Default page size
    page_size_query_param = 'limit' # Allows client to specify page size (e.g., ?limit=20)
    max_page_size = 100 # Maximum page size allowed

# --- Helper Functions ---
def _process_affiliate_referral(request, order, coupon_code=None):
    """
    Checks for an affiliate coupon code or cookie and attaches the affiliate
    to the order's 'referred_by' field. Prioritizes coupon code.
    Returns True if a cookie was found and should be deleted.
    """
    # Priority 1: Check for a coupon code
    if coupon_code:
        try:
            affiliate = User.objects.filter(coupon_code__iexact=coupon_code, is_active=True).first()
            if affiliate:
                if affiliate == request.user:
                    logger.warning(f"User {request.user.username} attempted self-referral via coupon. Ignoring.")
                else:
                    order.referred_by = affiliate
                    logger.info(f"Affiliate referral for order {order.id} attributed via coupon code '{coupon_code}' to {affiliate.username}.")
                    # Coupon was used, so we don't need to process a cookie.
                    # We still check for a cookie just to delete it and avoid future confusion.
                    return request.COOKIES.get(AFFILIATE_COOKIE_NAME) is not None
        except Exception as e:
            logger.error(f"Error processing affiliate coupon code {coupon_code}: {e}", exc_info=True)

    # Priority 2: Fallback to checking for a cookie
    affiliate_code = request.COOKIES.get(AFFILIATE_COOKIE_NAME)
    if not affiliate_code:
        return False

    logger.info(f"Affiliate cookie found with code: {affiliate_code}")
    try:
        affiliate = User.objects.filter(affiliate_code__iexact=affiliate_code, is_active=True).first()
        if not affiliate:
            logger.warning(f"Affiliate code '{affiliate_code}' is invalid or affiliate is inactive.")
            return True # Processed the cookie, it should be deleted.

        if affiliate == request.user:
            logger.warning(f"User {request.user.username} attempted self-referral via cookie. Ignoring.")
            return True # Processed the cookie, it should be deleted.

        # Attach the affiliate to the order instance. The signal will handle the rest.
        order.referred_by = affiliate

    except Exception as e:
        logger.error(f"Error processing affiliate code {affiliate_code}: {e}", exc_info=True)

    return True # A cookie was found and processed.

# --- Stripe Configuration ---
# Ensure STRIPE_SECRET_KEY is set in your settings/environment variables
stripe.api_key = settings.STRIPE_SECRET_KEY

# =============================================================================
# ORDER CREATION VIEW
# =============================================================================

class CreateOrderView(APIView):
    """
    Handles the creation of a new order from cart data.
    Validates stock, calculates totals, creates Order and OrderItem records.
    Initiates Stripe Checkout Session if payment method is Stripe.
    Manages stock levels atomically.
    *** Includes affiliate referral tracking via cookie. ***
    """
    permission_classes = [IsAuthenticated]
    serializer_class = CreateOrderSerializer
    # throttle_classes = [...] # Consider adding throttling


    @transaction.atomic # Ensure all database operations succeed or fail together
    def post(self, request, *args, **kwargs):
        serializer = self.serializer_class(data=request.data)
        if not serializer.is_valid():
            logger.warning(f"Order creation validation failed for user {request.user.username}: {serializer.errors}")
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        validated_data = serializer.validated_data
        items_data = validated_data['items']
        payment_method = validated_data['payment_method']
        shipping_address = validated_data['shipping_address']
        billing_address = validated_data.get('billing_address', shipping_address) # Default billing to shipping
        phone_number = validated_data['phone_number']
        coupon_code = validated_data.get('coupon_code')
        user = request.user

        total_amount = Decimal('0.00')
        order_items_to_create = []
        product_stock_updates = {} # {product_instance: quantity_to_deduct}

        # --- 1. Validate Products & Stock, Prepare Order Items ---
        try:
            product_ids = [item['product_id'] for item in items_data]
            # Lock products for update to prevent race conditions on stock
            products = Product.objects.select_for_update().filter(id__in=product_ids)
            products_dict = {p.id: p for p in products}

            for item_data in items_data:
                product_id = item_data['product_id']
                quantity = item_data['quantity']

                product = products_dict.get(product_id)
                if not product:
                    raise Product.DoesNotExist(f"Product with ID {product_id} not found.")

                logger.debug(f"Stock check for Product ID {product.id} ('{product.title}'): Available={product.stock}, Requested={quantity}")
                if product.stock < quantity:
                    raise drf_serializers.ValidationError(
                        f"Insufficient stock for product '{product.title}'. Available: {product.stock}, Requested: {quantity}"
                    )

                # Use the price sent from frontend (includes sale prices), fallback to product price
                frontend_price = item_data.get('price')
                item_price = Decimal(str(frontend_price if frontend_price is not None else product.price))
                item_total = item_price * Decimal(quantity)
                total_amount += item_total
                
                # Debug logging
                logger.info(f"Order creation - Product: {product.title}, Frontend price: {frontend_price}, Product price: {product.price}, Final price: {item_price}")

                order_items_to_create.append(
                    OrderItem(
                        # order will be set later
                        product=product,
                        quantity=quantity,
                        price=item_price, # Use the price sent from frontend (includes sale prices)
                        product_title=product.title # Denormalize title
                    )
                )
                # Store product instance for stock update later
                product_stock_updates[product] = quantity

        except Product.DoesNotExist as e:
             logger.error(f"Order creation failed: {e}")
             return Response({"detail": str(e)}, status=status.HTTP_404_NOT_FOUND)
        except drf_serializers.ValidationError as e:
            logger.warning(f"Order creation validation error: {e.detail}")
            # Return the specific validation error detail
            error_detail = e.detail[0] if isinstance(e.detail, list) else e.detail
            return Response({"detail": error_detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
             logger.error(f"Unexpected error during order validation: {e}", exc_info=True)
             return Response({"detail": "An unexpected error occurred during product validation."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        # --- 2. Create Order Instance ---
        # Instantiate the Order object but don't save it yet.
        order = Order(
            user=user,
            total_amount=total_amount,
            payment_method=payment_method,
            shipping_address=shipping_address,
            billing_address=billing_address,
            phone_number=phone_number,
            status=Order.StatusChoices.PENDING
        )

        # --- 3. Handle Affiliate Referral (sets order.referred_by if applicable) ---
        should_delete_cookie = _process_affiliate_referral(request, order, coupon_code)

        # --- 4. Save the Order (this will trigger the post_save signal) ---
        order.save()
        logger.info(f"Order {order.id} created for user {user.username} with status PENDING.")

        # --- 5. Associate OrderItems with Order and Bulk Create ---
        for item in order_items_to_create:
            item.order = order
        OrderItem.objects.bulk_create(order_items_to_create)
        logger.debug(f"Created {len(order_items_to_create)} OrderItems for Order {order.id}.")

        # --- Create AffiliateReferral and Calculate Commission (Best Practice) ---
        from .signals import _calculate_per_product_commission
        from .models import AffiliateReferral
        if order.referred_by:
            commission_amount = _calculate_per_product_commission(order)
            AffiliateReferral.objects.create(
                affiliate=order.referred_by,
                referred_user=order.user,
                order=order,
                commission_amount=commission_amount,
                status=AffiliateReferral.ReferralStatus.PENDING
            )

        # --- 6. Update Product Stock ---
        for product, quantity_to_deduct in product_stock_updates.items():
            # Product is already locked from select_for_update earlier
            product.stock -= quantity_to_deduct
            product.save(update_fields=['stock'])
            logger.debug(f"Deducted {quantity_to_deduct} stock for Product ID {product.id}. New stock: {product.stock}")

        # --- 7. Handle Payment Method Specific Logic (Stripe Checkout) ---
        response_data = {'order_id': order.id}
        if payment_method == Order.PaymentMethodChoices.STRIPE:
            try:
                # Construct absolute URLs for Stripe redirects
                # NOTE: Ensure FRONTEND_URL in settings is correct for your deployment environment
                frontend_base_url = getattr(settings, 'FRONTEND_URL', request.build_absolute_uri('/'))
                success_url_path = settings.FRONTEND_CHECKOUT_SUCCESS_URL # e.g., '/order-confirmation/'
                cancel_url_path = settings.FRONTEND_CHECKOUT_CANCEL_URL   # e.g., '/checkout/'

                # Append query parameters for frontend use
                success_url = urljoin(frontend_base_url, f"{success_url_path}?order_id={order.id}&session_id={{CHECKOUT_SESSION_ID}}")
                cancel_url = urljoin(frontend_base_url, cancel_url_path)

                line_items = []
                for item in order_items_to_create:
                    line_items.append({
                        'price_data': {
                            'currency': settings.STRIPE_CURRENCY,
                            'product_data': {
                                'name': item.product_title,
                                # 'images': [item.product.get_image_url()] # Optional: Add product image
                            },
                            'unit_amount': int(item.price * 100), # Price in cents
                        },
                        'quantity': item.quantity,
                    })

                checkout_session = stripe.checkout.Session.create(
                    payment_method_types=['card'],
                    line_items=line_items,
                    mode='payment',
                    success_url=success_url,
                    cancel_url=cancel_url,
                    metadata={'order_id': order.id}, # Crucial for webhook reconciliation
                    client_reference_id=order.id, # Useful reference
                    customer_email=user.email if user.email else None, # Pre-fill email if available
                )

                response_data['stripe_checkout_url'] = checkout_session.url
                logger.info(f"Stripe Checkout Session created for Order {order.id}. URL: {checkout_session.url}")

            except stripe.error.StripeError as e:
                 logger.error(f"Stripe Error creating Checkout Session for Order {order.id}: {e}", exc_info=True)
                 # Return error but include order_id so frontend knows order exists (pending payment)
                 return Response(
                     {"detail": f"Could not initiate payment session: {str(e)}", "order_id": order.id},
                     status=status.HTTP_500_INTERNAL_SERVER_ERROR
                 )
            except AttributeError as e:
                 logger.error(f"Configuration Error for Stripe Checkout: Missing setting? {e}", exc_info=True)
                 return Response({"detail": "Server configuration error prevents payment initiation."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            except Exception as e:
                 logger.error(f"Unexpected error during Stripe Checkout Session creation for Order {order.id}: {e}", exc_info=True)
                 return Response({"detail": "An unexpected error occurred during payment processing."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        # --- 8. Return Success Response ---
        # For COD/Other: {'order_id': order.id}
        # For Stripe: {'order_id': order.id, 'stripe_checkout_url': session.url}
        response = Response(response_data, status=status.HTTP_201_CREATED)

        # --- 9. Delete affiliate cookie after successful processing ---
        if should_delete_cookie:
            # Be explicit about the path to ensure the cookie is deleted correctly.
            # This must match the path set on the frontend ('/').
            response.delete_cookie(
                AFFILIATE_COOKIE_NAME,
                path='/',
                samesite='None' # Match the samesite policy used when setting the cookie
            )
            logger.info(f"Deleted affiliate cookie '{AFFILIATE_COOKIE_NAME}' for user {request.user.username} after order {order.id} creation.")
        return response

# =============================================================================
# STRIPE WEBHOOK VIEW
# =============================================================================

@method_decorator(csrf_exempt, name='dispatch')
class StripeWebhookView(APIView):
    """
    Handles incoming webhooks from Stripe to update order status asynchronously.
    Listens for 'checkout.session.completed', 'payment_intent.succeeded',
    and 'payment_intent.payment_failed'.
    Ensures idempotency by checking order status before updates.
    Handles stock rollback on payment failure.
    *** Needs modification to handle commission calculation on success. ***
    """
    permission_classes = [AllowAny] # Webhook comes from Stripe, not a logged-in user
    authentication_classes = []

    def post(self, request, *args, **kwargs):
        payload = request.body
        sig_header = request.META.get('HTTP_STRIPE_SIGNATURE')
        endpoint_secret = settings.STRIPE_WEBHOOK_SECRET

        if not endpoint_secret:
            logger.critical("Stripe webhook secret is not configured in settings.")
            return HttpResponse(status=500, content="Webhook secret not configured.")
        if not payload or not sig_header:
            logger.warning("Stripe webhook request missing payload or signature header.")
            return HttpResponse(status=400, content="Missing payload or signature.")

        event = None
        try:
            event = stripe.Webhook.construct_event(payload, sig_header, endpoint_secret)
            logger.info(f"Received Stripe event: {event.type} (ID: {event.id})")
        except ValueError as e: # Invalid payload
            logger.error(f"Stripe webhook error: Invalid payload - {e}")
            return HttpResponse(status=400, content="Invalid payload.")
        except stripe.error.SignatureVerificationError as e: # Invalid signature
            logger.error(f"Stripe webhook error: Invalid signature - {e}")
            return HttpResponse(status=400, content="Invalid signature.")
        except Exception as e: # Other construction errors
            logger.error(f"Stripe webhook error: Unexpected error constructing event - {e}", exc_info=True)
            return HttpResponse(status=500, content="Error constructing event.")

        # --- Handle Specific Stripe Events ---
        event_handled = False
        try:
            if event.type == 'checkout.session.completed':
                session = event.data.object
                order_id = session.metadata.get('order_id')
                payment_intent_id = session.payment_intent
                if order_id and payment_intent_id:
                    # Pass the session object which contains amount details if needed later
                    self._handle_payment_success(order_id, payment_intent_id, event.type, session=session)
                    event_handled = True
                else:
                    logger.error(f"Missing order_id or payment_intent in {event.type} metadata. Session ID: {session.id}")

            elif event.type == 'payment_intent.succeeded':
                payment_intent = event.data.object
                order_id = payment_intent.metadata.get('order_id')
                if order_id:
                    # Pass the payment_intent object which contains amount details
                    self._handle_payment_success(order_id, payment_intent.id, event.type, payment_intent=payment_intent)
                    event_handled = True
                else:
                    logger.error(f"Missing order_id in {event.type} metadata. PI ID: {payment_intent.id}")

            elif event.type == 'payment_intent.payment_failed':
                payment_intent = event.data.object
                order_id = payment_intent.metadata.get('order_id')
                if order_id:
                    self._handle_payment_failure(order_id, event.type)
                    event_handled = True
                else:
                    logger.error(f"Missing order_id in {event.type} metadata. PI ID: {payment_intent.id}")

        except Exception as e:
            # Catch unexpected errors during handling logic
            logger.error(f"Error handling Stripe event {event.type} (ID: {event.id}): {e}", exc_info=True)
            # Return 500 so Stripe might retry (depending on the error)
            return HttpResponse(status=500, content="Error processing webhook event.")

        if not event_handled:
            logger.info(f'Unhandled Stripe event type: {event.type}')

        # Acknowledge receipt of the event to Stripe
        return HttpResponse(status=200)

    # --- MODIFIED: Added event_obj parameter ---
    def _handle_payment_success(self, order_id, payment_intent_id, event_type, session=None, payment_intent=None):
        """
        Handles successful payment events.
        *** Needs modification to calculate and record commission. ***
        """
        try:
            with transaction.atomic():
                # Use select_related to fetch referral if it exists
                order = Order.objects.select_related('referral').select_for_update().get(id=order_id)

                # Idempotency check: Only update if status is PENDING
                if order.status == Order.StatusChoices.PENDING:
                    from django.utils import timezone
                    order.status = Order.StatusChoices.PAID # Or PROCESSING, depending on workflow
                    # Store the confirmed PaymentIntent ID
                    order.stripe_payment_intent_id = payment_intent_id
                    order.completed_at = timezone.now()
                    order.save(update_fields=['status', 'stripe_payment_intent_id', 'completed_at'])
                    logger.info(f"Order {order_id} status updated to {order.status} and completed_at set. PI: {payment_intent_id}")

                    # --- START: Commission Calculation Logic (Placeholder) ---
                    # Check if this order has an associated referral
                    if hasattr(order, 'referral') and order.referral:
                        # Lock the referral row for update as well
                        # Note: select_for_update() on the order already locks related rows
                        # if the relation is one-to-one or foreign key from the locked model.
                        # So, explicitly locking referral might be redundant but safe.
                        # referral = AffiliateReferral.objects.select_for_update().get(pk=order.referral.pk)
                        referral = order.referral

                        # Ensure referral is still PENDING before processing
                        if referral.status == AffiliateReferral.ReferralStatus.PENDING:
                            logger.info(f"Calculating commission for Referral ID {referral.id} linked to Order {order_id}.")
                            try:                                
                                commission_amount = _calculate_per_product_commission(order)
                                referral.commission_amount = commission_amount
                                referral.status = AffiliateReferral.ReferralStatus.COMPLETED # Mark as completed, pending admin approval/payout
                                referral.save(update_fields=['commission_amount', 'status'])
                                logger.info(f"Commission calculated: {referral.commission_amount}. Referral {referral.id} status updated to {referral.status}.")
                            except Exception as e_comm:
                                logger.error(f"Error calculating or saving commission for Referral ID {referral.id}: {e_comm}", exc_info=True)
                        else:
                            logger.warning(f"Referral ID {referral.id} for Order {order_id} is not PENDING (Status: {referral.status}). Skipping commission calculation.")
                    else:
                        logger.info(f"Order {order_id} has no associated affiliate referral.")
                    # --- END: Commission Calculation Logic (Placeholder) ---

                    # TODO: Trigger order confirmation email/notification to user/admin

                elif order.stripe_payment_intent_id == payment_intent_id:
                     logger.info(f"Order {order_id} already processed with PI {payment_intent_id} (Status: {order.status}). Ignoring duplicate {event_type}.")
                else:
                     # This case might indicate an issue if the PI ID doesn't match an already processed order
                     logger.warning(f"Order {order_id} is not PENDING (Status: {order.status}) but received {event_type}. DB PI: {order.stripe_payment_intent_id}, Event PI: {payment_intent_id}")

        except Order.DoesNotExist:
            logger.error(f"Order {order_id} not found when handling {event_type}.")
            # Don't raise here, just log. Stripe won't retry 404s typically.
        # Let other DB errors propagate to the main handler to return 500

    def _handle_payment_failure(self, order_id, event_type):
        """Handles failed payment events and rolls back stock."""
        try:
            with transaction.atomic():
                # Also lock the referral if it exists when locking the order
                order = Order.objects.select_related('referral').select_for_update().get(id=order_id)

                # Idempotency check: Only process if status is PENDING
                if order.status == Order.StatusChoices.PENDING:
                    order.status = Order.StatusChoices.FAILED
                    order.save(update_fields=['status'])
                    logger.warning(f"Order {order_id} status updated to FAILED via {event_type}.")

                    # --- START: Update Referral Status on Failure ---
                    if hasattr(order, 'referral') and order.referral:
                        referral = order.referral
                        if referral.status == AffiliateReferral.ReferralStatus.PENDING:
                            referral.status = AffiliateReferral.ReferralStatus.CANCELLED # Mark referral as cancelled due to failed payment
                            referral.save(update_fields=['status'])
                            logger.info(f"Referral ID {referral.id} status updated to CANCELLED due to failed payment for Order {order_id}.")
                    # --- END: Update Referral Status on Failure ---

                    # --- Rollback Stock ---
                    logger.info(f"Rolling back stock for failed Order {order_id}...")
                    items_to_rollback = order.items.select_related('product').all()
                    for item in items_to_rollback:
                        if item.product:
                            try:
                                # Lock product row for update
                                product_to_update = Product.objects.select_for_update().get(pk=item.product.id)
                                product_to_update.stock += item.quantity
                                product_to_update.save(update_fields=['stock'])
                                logger.info(f"  - Restored {item.quantity} stock for Product ID {item.product.id}. New stock: {product_to_update.stock}")
                            except Product.DoesNotExist:
                                 logger.error(f"  - Product ID {item.product.id} not found during stock rollback for Order {order_id}.")
                            except Exception as e_stock:
                                 # Log error but continue trying to rollback other items
                                 logger.error(f"  - Error rolling back stock for Product ID {item.product.id}: {e_stock}", exc_info=True)
                        else:
                            # This indicates data integrity issue (OrderItem without Product)
                            logger.warning(f"  - OrderItem ID {item.id} in Order {order_id} has no associated product during stock rollback.")
                    # TODO: Notify user/admin about payment failure
                else:
                    logger.info(f"Order {order_id} already processed or in non-pending state ({order.status}). Ignoring {event_type}.")

        except Order.DoesNotExist:
            logger.error(f"Order {order_id} not found when handling {event_type}.")
        # Let other DB errors propagate

# =============================================================================
# CUSTOMER ORDER VIEWS
# =============================================================================
# ... (OrderListView, OrderDetailView remain unchanged) ...
class OrderListView(generics.ListAPIView):
    """Lists orders for the currently authenticated CUSTOMER."""
    serializer_class = CustomerOrderSerializer
    permission_classes = [IsAuthenticated] # Only authenticated users can see their orders
    pagination_class = StandardResultsSetPagination # Apply pagination

    def get_queryset(self):
        """Returns orders belonging to the requesting user, newest first."""
        user = self.request.user # Get the authenticated user
        # Use WARNING level to make it stand out in the logs
        logger.warning(f"OrderListView: Request from user: {user.username} (ID: {user.id}) - Is authenticated: {user.is_authenticated}")
        return Order.objects.filter(user=user).prefetch_related(
            'items__product' # Efficiently fetch items and their products
        ).order_by('-created_at')

class OrderDetailView(generics.RetrieveAPIView):
    """Retrieves details for a specific order belonging to the authenticated CUSTOMER."""
    serializer_class = CustomerOrderSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'pk' # Use order ID from URL

    def get_queryset(self):
        """Returns the specific order if it belongs to the requesting user."""
        user = self.request.user
        return Order.objects.filter(user=user).prefetch_related(
            'items__product'
        )
# =============================================================================
# VENDOR ORDER VIEWS
# =============================================================================
# ... (VendorOrderListView, VendorOrderDetailView remain unchanged) ...
class VendorOrderListView(generics.ListAPIView):
    """Lists orders containing products sold by the authenticated VENDOR."""
    serializer_class = VendorOrderSerializer
    permission_classes = [IsAuthenticated, IsVendorOrReadOnly] # Uses custom vendor permission
    # pagination_class = YourPaginationClass # Optional: Add pagination
    # filter_backends = [DjangoFilterBackend, filters.OrderingFilter] # Optional: Add filtering/ordering
    # filterset_fields = ['status', 'created_at']
    # ordering_fields = ['created_at', 'total_amount']

    def get_queryset(self):
        """
        Returns Orders containing at least one product sold by the vendor.
        Prefetches only the vendor's items within each order.
        """
        user = self.request.user
        # Ensure the user is actually a vendor (permission class also checks this)
        if not (hasattr(user, 'role') and user.role == User.Role.VENDOR):
             return Order.objects.none()

        # Filter orders containing vendor's products
        vendor_orders_qs = Order.objects.filter(
            items__product__vendor=user
        ).select_related('user').distinct().order_by('-created_at') # Fetch user details efficiently

        # Prefetch ONLY the items belonging to this vendor within these orders
        vendor_items_prefetch = Prefetch(
            'items',
            queryset=OrderItem.objects.filter(product__vendor=user).select_related('product'),
            # No 'to_attr' needed, uses the default 'items' relation name
        )
        return vendor_orders_qs.prefetch_related(vendor_items_prefetch)

class VendorOrderDetailView(generics.RetrieveAPIView):
    """Retrieves details for a specific order containing vendor's products."""
    serializer_class = VendorOrderSerializer
    permission_classes = [IsAuthenticated, IsVendorOrReadOnly]
    lookup_field = 'pk'

    def get_queryset(self):
        """
        Returns the specific Order if it contains vendor's products.
        Prefetches only the vendor's items within that order.
        """
        user = self.request.user
        if not (hasattr(user, 'role') and user.role == User.Role.VENDOR):
             return Order.objects.none()

        # Filter orders containing vendor's products
        vendor_orders_qs = Order.objects.filter(
            items__product__vendor=user
        ).select_related('user').distinct()

        # Prefetch only the vendor's items
        vendor_items_prefetch = Prefetch(
            'items',
            queryset=OrderItem.objects.filter(product__vendor=user).select_related('product'),
        )
        return vendor_orders_qs.prefetch_related(vendor_items_prefetch)
# =============================================================================
# ADMIN ORDER MANAGEMENT VIEWS
# =============================================================================
# ... (AdminOrderListView, AdminOrderDetailView remain unchanged) ...
class AdminOrderListView(generics.ListAPIView):
    """
    Admin view to list ALL orders with filtering, searching, and ordering.
    Requires ADMIN role.
    """
    serializer_class = AdminOrderSerializer
    permission_classes = [IsAuthenticated, IsRole]
    required_role = User.Role.ADMIN # For IsRole permission check
    # pagination_class = YourPaginationClass # Optional: Add pagination

    # Define filtering, searching, ordering capabilities
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        'status': ['exact', 'in'], # ?status=PENDING or ?status__in=PENDING,PROCESSING
        'user__id': ['exact'],     # ?user__id=123
        'payment_method': ['exact'], # ?payment_method=STRIPE
        'created_at': ['date__gte', 'date__lte', 'range'], # ?created_at__date__gte=YYYY-MM-DD
    }
    search_fields = [
        'id', # Order ID
        'user__username',
        'user__email',
        'phone_number',
        'shipping_address',
        'items__product_title', # Search within item titles
        'stripe_payment_intent_id',
    ]
    ordering_fields = ['created_at', 'updated_at', 'total_amount', 'status', 'user__username']
    ordering = ['-created_at'] # Default ordering

    def get_queryset(self):
        """Returns all orders, optimized for admin listing."""
        return Order.objects.all().select_related('user').prefetch_related(
            'items__product' # Fetch all items and their products
        ) # Ordering is handled by OrderingFilter or default

    def list(self, request, *args, **kwargs):
        logger.info(f"Admin '{request.user.username}' accessed order list. Params: {request.query_params}")
        return super().list(request, *args, **kwargs)

class AdminOrderDetailView(generics.RetrieveUpdateAPIView):
    """
    Admin view to retrieve and update a specific order (e.g., status, shipping address).
    Requires ADMIN role. Allows GET, PATCH, PUT.
    """
    serializer_class = AdminOrderSerializer
    permission_classes = [IsAuthenticated, IsRole]
    required_role = User.Role.ADMIN
    lookup_field = 'pk'

    def get_queryset(self):
        """Returns any order, optimized for admin detail view."""
        return Order.objects.all().select_related('user', 'referral__affiliate').prefetch_related(
            'items__product' # Keep this prefetch
        )

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object() # Handles 404
        logger.info(f"Admin '{request.user.username}' retrieved order details for ID: {instance.id}")
        return super().retrieve(request, *args, **kwargs)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False) # Check if it's a PATCH request
        instance = self.get_object()
        action = 'partially updated' if partial else 'updated'
        logger.info(f"Admin '{request.user.username}' attempting to {action} order ID: {instance.id} with data: {request.data}")

        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        try:
            serializer.is_valid(raise_exception=True)

            self.perform_update(serializer) # Saves the instance
            logger.info(f"Admin '{request.user.username}' successfully {action} order ID: {instance.id}")

            # Clear prefetched data cache if it exists after update
            if getattr(instance, '_prefetched_objects_cache', None):
                instance._prefetched_objects_cache = {}

            return Response(serializer.data)
        except drf_serializers.ValidationError as e:
             logger.warning(f"Admin update failed for order ID {instance.id}. Validation Error: {e.detail}")
             return Response(e.detail, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
             logger.error(f"Unexpected error during admin update for order ID {instance.id}: {e}", exc_info=True)
             return Response({"detail": "An unexpected error occurred during the update."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    # Note: DELETE is intentionally omitted. Orders should typically be cancelled via status update, not deleted.

class AffiliatePayoutRequestView(APIView):
    """
    Handle affiliate payout requests.
    - GET: List user's payout requests
    - POST: Create a new payout request
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """List user's payout requests"""
        payout_requests = AffiliatePayoutRequest.objects.filter(affiliate=request.user).order_by('-created_at')
        serializer = AffiliatePayoutRequestListSerializer(payout_requests, many=True)
        return Response(serializer.data)

    def post(self, request):
        """Create a new payout request"""
        print(f"Received payout request data: {request.data}")
        
        # Calculate available balance (sum of APPROVED referrals)
        available_balance = AffiliateReferral.objects.filter(
            affiliate=request.user,
            status=AffiliateReferral.ReferralStatus.APPROVED
        ).aggregate(total=Sum('commission_amount'))['total'] or Decimal('0.00')

        # Check if user has pending payout requests
        pending_requests = AffiliatePayoutRequest.objects.filter(
            affiliate=request.user,
            status__in=[AffiliatePayoutRequest.PayoutStatus.PENDING, AffiliatePayoutRequest.PayoutStatus.APPROVED]
        ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')

        # Available amount for new request
        available_for_request = available_balance - pending_requests

        print(f"Available balance: {available_balance}, Pending requests: {pending_requests}, Available for request: {available_for_request}")

        if available_for_request < 50:
            return Response(
                {"detail": f"Insufficient balance. Available: ${available_for_request}, Minimum: $50"},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Use the available amount as the request amount (or let user specify)
        request_amount = min(available_for_request, Decimal(request.data.get('amount', available_for_request)))
        
        # Round to 2 decimal places to avoid precision issues
        request_amount = request_amount.quantize(Decimal('0.01'))

        if request_amount < 50:
            return Response(
                {"detail": "Minimum payout amount is $50"},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate payment details
        payment_method = request.data.get('payment_method')
        payment_details = request.data.get('payment_details')

        print(f"Payment method: {payment_method}, Payment details: {payment_details}")

        if not payment_method:
            return Response(
                {"detail": "Payment method is required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not payment_details:
            return Response(
                {"detail": "Payment details are required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer_data = {
            'amount': request_amount,
            'payment_method': payment_method,
            'payment_details': payment_details
        }
        print(f"Serializer data: {serializer_data}")
        
        serializer = AffiliatePayoutRequestSerializer(data=serializer_data, context={'request': request})
        
        if serializer.is_valid():
            payout_request = serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        else:
            print(f"Serializer errors: {serializer.errors}")
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AffiliateBalanceView(APIView):
    """
    Get affiliate's commission balance breakdown.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Get user's commission balance and payout eligibility"""
        user = request.user
        
        # Calculate balances by status
        balances = AffiliateReferral.objects.filter(affiliate=user).aggregate(
            pending=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.PENDING)),
            completed=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.COMPLETED)),
            approved=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.APPROVED)),
            paid=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.PAID)),
            cancelled=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.CANCELLED))
        )

        # Calculate pending payout requests
        pending_payouts = AffiliatePayoutRequest.objects.filter(
            affiliate=user,
            status__in=[AffiliatePayoutRequest.PayoutStatus.PENDING, AffiliatePayoutRequest.PayoutStatus.APPROVED]
        ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')

        # Available for new payout request
        approved_balance = balances['approved'] or Decimal('0.00')
        available_for_payout = approved_balance - pending_payouts

        # Debug information
        print(f"Debug - User: {user.username}")
        print(f"Debug - Approved balance: {balances['approved']}")
        print(f"Debug - Pending payouts: {pending_payouts}")
        print(f"Debug - Available for payout: {available_for_payout}")
        print(f"Debug - Can request payout: {available_for_payout >= 50}")
        
        return Response({
            'balances': {
                'pending': balances['pending'] or Decimal('0.00'),
                'completed': balances['completed'] or Decimal('0.00'),
                'approved': balances['approved'] or Decimal('0.00'),
                'paid': balances['paid'] or Decimal('0.00'),
                'cancelled': balances['cancelled'] or Decimal('0.00'),
            },
            'payout_info': {
                'available_for_payout': available_for_payout,
                'pending_payouts': pending_payouts,
                'can_request_payout': available_for_payout >= 50,
                'minimum_payout': 50
            }
        })


class AffiliateTermsView(APIView):
    """
    Get the current active affiliate terms and conditions.
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        try:
            # Get the currently active terms
            terms = AffiliateTerms.objects.filter(is_active=True).first()
            if not terms:
                raise Http404("No active terms found.")
            
            serializer = AffiliateTermsSerializer(terms)
            return Response(serializer.data)
        except Exception as e:
            return Response(
                {'error': 'Failed to retrieve terms.'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class AcceptAffiliateTermsView(APIView):
    """
    Accept the current affiliate terms and conditions.
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        try:
            # Get the currently active terms
            terms = AffiliateTerms.objects.filter(is_active=True).first()
            if not terms:
                return Response(
                    {'error': 'No active terms found.'}, 
                    status=status.HTTP_404_NOT_FOUND
                )
            
            serializer = AcceptTermsSerializer(data=request.data)
            if not serializer.is_valid():
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
            # Check if user already accepted this version
            existing_acceptance = AffiliateTermsAcceptance.objects.filter(
                affiliate=request.user,
                terms_version=terms.version
            ).first()
            
            if existing_acceptance:
                return Response(
                    {'error': 'You have already accepted these terms.'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Create acceptance record
            acceptance = AffiliateTermsAcceptance.objects.create(
                affiliate=request.user,
                terms_version=terms.version,
                ip_address=self.get_client_ip(request),
                user_agent=request.META.get('HTTP_USER_AGENT', '')
            )
            
            acceptance_serializer = AffiliateTermsAcceptanceSerializer(acceptance)
            return Response(
                {
                    'message': 'Terms accepted successfully.',
                    'acceptance': acceptance_serializer.data
                },
                status=status.HTTP_201_CREATED
            )
            
        except Exception as e:
            return Response(
                {'error': 'Failed to accept terms.'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip


class AffiliateTermsAcceptanceView(APIView):
    """
    Get the current user's terms acceptance status.
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        try:
            # Get the currently active terms
            active_terms = AffiliateTerms.objects.filter(is_active=True).first()
            if not active_terms:
                return Response(
                    {'error': 'No active terms found.'}, 
                    status=status.HTTP_404_NOT_FOUND
                )
            
            # Check if user has accepted the current terms
            acceptance = AffiliateTermsAcceptance.objects.filter(
                affiliate=request.user,
                terms_version=active_terms.version
            ).first()
            
            response_data = {
                'current_terms': AffiliateTermsSerializer(active_terms).data,
                'has_accepted': acceptance is not None,
                'accepted_at': acceptance.accepted_at if acceptance else None,
                'needs_acceptance': acceptance is None
            }
            
            return Response(response_data)
            
        except Exception as e:
            return Response(
                {'error': 'Failed to check acceptance status.'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdminUser])
def fraud_detection_summary(request):
    """
    Get fraud detection summary statistics for admin dashboard.
    """
    service = FraudDetectionService()
    summary = service.get_fraud_summary()
    
    return Response({
        'summary': summary,
        'recent_flags': AffiliateFraudFlag.objects.filter(
            created_at__gte=timezone.now() - timedelta(days=7)
        ).count(),
        'pending_investigation': AffiliateFraudFlag.objects.filter(
            status__in=[AffiliateFraudFlag.Status.PENDING, AffiliateFraudFlag.Status.INVESTIGATING]
        ).count(),
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated, IsAdminUser])
def run_fraud_detection(request):
    """
    Manually trigger fraud detection for all affiliates or a specific affiliate.
    """
    affiliate_id = request.data.get('affiliate_id')
    
    service = FraudDetectionService()
    
    if affiliate_id:
        try:
            affiliate = User.objects.get(id=affiliate_id)
            flags_created = service.run_fraud_detection(affiliate)
            return Response({
                'message': f'Fraud detection completed for {affiliate.username}',
                'flags_created': len(flags_created),
                'affiliate': affiliate.username
            })
        except User.DoesNotExist:
            return Response(
                {'error': 'Affiliate not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )
    else:
        flags_created = service.run_fraud_detection()
        return Response({
            'message': 'Fraud detection completed for all affiliates',
            'flags_created': len(flags_created)
        })


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdminUser])
def fraud_flags_list(request):
    """
    Get list of fraud flags with filtering and pagination.
    """
    flags = AffiliateFraudFlag.objects.select_related('affiliate', 'resolved_by')
    
    # Filtering
    status_filter = request.query_params.get('status')
    severity_filter = request.query_params.get('severity')
    flag_type_filter = request.query_params.get('flag_type')
    affiliate_filter = request.query_params.get('affiliate')
    
    if status_filter:
        flags = flags.filter(status=status_filter)
    if severity_filter:
        flags = flags.filter(severity=severity_filter)
    if flag_type_filter:
        flags = flags.filter(flag_type=flag_type_filter)
    if affiliate_filter:
        flags = flags.filter(affiliate__username__icontains=affiliate_filter)
    
    # Pagination
    paginator = Paginator(flags, 20)
    page_number = request.query_params.get('page', 1)
    
    try:
        page_obj = paginator.page(page_number)
    except (PageNotAnInteger, EmptyPage):
        page_obj = paginator.page(1)
    
    serializer = AffiliateFraudFlagSerializer(page_obj, many=True)
    
    return Response({
        'results': serializer.data,
        'count': paginator.count,
        'total_pages': paginator.num_pages,
        'current_page': page_obj.number,
        'has_next': page_obj.has_next(),
        'has_previous': page_obj.has_previous(),
    })


@api_view(['PATCH'])
@permission_classes([IsAuthenticated, IsAdminUser])
def update_fraud_flag(request, flag_id):
    """
    Update fraud flag status and add admin notes.
    """
    try:
        flag = AffiliateFraudFlag.objects.get(id=flag_id)
    except AffiliateFraudFlag.DoesNotExist:
        return Response(
            {'error': 'Fraud flag not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )
    
    # Update status
    new_status = request.data.get('status')
    if new_status and new_status in dict(AffiliateFraudFlag.Status.choices):
        flag.status = new_status
        if new_status in [AffiliateFraudFlag.Status.RESOLVED, AffiliateFraudFlag.Status.CONFIRMED, AffiliateFraudFlag.Status.FALSE_POSITIVE]:
            flag.resolved_by = request.user
            flag.resolved_at = timezone.now()
    
    # Update admin notes
    admin_notes = request.data.get('admin_notes')
    if admin_notes is not None:
        flag.admin_notes = admin_notes
    
    flag.save()
    
    serializer = AffiliateFraudFlagSerializer(flag)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdminUser])
def fraud_rules_list(request):
    """
    Get list of fraud detection rules.
    """
    rules = AffiliateFraudRule.objects.all()
    serializer = AffiliateFraudRuleSerializer(rules, many=True)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated, IsAdminUser])
def create_fraud_rule(request):
    """
    Create a new fraud detection rule.
    """
    serializer = AffiliateFraudRuleSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated, IsAdminUser])
def update_fraud_rule(request, rule_id):
    """
    Update a fraud detection rule.
    """
    try:
        rule = AffiliateFraudRule.objects.get(id=rule_id)
    except AffiliateFraudRule.DoesNotExist:
        return Response(
            {'error': 'Fraud rule not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )
    
    serializer = AffiliateFraudRuleSerializer(rule, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def payout_settings_methods(request):
    """Get user's payout methods"""
    try:
        # Use session storage for demo purposes
        # In production, this would use a database model
        user_methods = request.session.get(f'payout_methods_{request.user.id}', [])
        print(f"Debug - User {request.user.id}: Retrieved {len(user_methods)} payment methods")
        print(f"Debug - Methods: {user_methods}")
        return Response(user_methods)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_payout_method(request):
    """Add a new payout method"""
    try:
        # Validate required fields
        required_fields = ['type', 'display_name', 'account_details']
        for field in required_fields:
            if not request.data.get(field):
                return Response(
                    {'error': f'{field} is required'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
        
        # Create new method with UUID for guaranteed uniqueness
        new_method = {
            'id': str(uuid.uuid4()),
            'type': request.data['type'],
            'display_name': request.data['display_name'],
            'account_details': request.data['account_details'],
            'is_default': request.data.get('is_default', False),
            'status': 'active',
            'created_at': timezone.now().isoformat()
        }
        
        # Get existing methods or create empty list
        user_methods = request.session.get(f'payout_methods_{request.user.id}', [])
        
        # If this is the first method, make it default
        if not user_methods:
            new_method['is_default'] = True
        
        # If setting as default, unset others
        if new_method['is_default']:
            for method in user_methods:
                method['is_default'] = False
        
        # Add new method
        user_methods.append(new_method)
        request.session[f'payout_methods_{request.user.id}'] = user_methods
        
        print(f"Debug - User {request.user.id}: Added payment method {new_method['id']}")
        print(f"Debug - Total methods now: {len(user_methods)}")
        
        return Response({
            'message': 'Payment method added successfully',
            'method': new_method
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def remove_payout_method(request, method_id):
    """Remove a payout method"""
    try:
        user_methods = request.session.get(f'payout_methods_{request.user.id}', [])
        
        # Find and remove the method
        method_to_remove = None
        for method in user_methods:
            if method['id'] == method_id:
                method_to_remove = method
                break
        
        if not method_to_remove:
            return Response(
                {'error': 'Payment method not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Allow removing the default method if it's the only one (for reset purposes)
        if method_to_remove['is_default'] and len(user_methods) == 1:
            # Clear all methods for this user
            request.session[f'payout_methods_{request.user.id}'] = []
            return Response({'message': 'All payment methods removed successfully'}, status=status.HTTP_200_OK)
        
        # Don't allow removing the default method if there are other methods
        if method_to_remove['is_default'] and len(user_methods) > 1:
            return Response(
                {'error': 'Cannot remove the default payment method. Set another method as default first.'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Remove the method
        user_methods.remove(method_to_remove)
        request.session[f'payout_methods_{request.user.id}'] = user_methods
        
        # If we removed the default method, make the first remaining method default
        if method_to_remove['is_default'] and user_methods:
            user_methods[0]['is_default'] = True
        
        return Response({'message': 'Payment method removed successfully'}, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def set_default_payout_method(request, method_id):
    """Set a payout method as default"""
    try:
        user_methods = request.session.get(f'payout_methods_{request.user.id}', [])
        
        # Find the method to set as default
        method_to_set = None
        for method in user_methods:
            if method['id'] == method_id:
                method_to_set = method
                break
        
        if not method_to_set:
            return Response(
                {'error': 'Payment method not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Set all methods as non-default first
        for method in user_methods:
            method['is_default'] = False
        
        # Set the selected method as default
        method_to_set['is_default'] = True
        
        # Save back to session
        request.session[f'payout_methods_{request.user.id}'] = user_methods
        
        print(f"Debug - User {request.user.id}: Set payment method {method_id} as default")
        
        return Response({'message': 'Default payment method updated successfully'}, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
