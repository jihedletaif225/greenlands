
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
)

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
]
