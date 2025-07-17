
# products/urls.py
from django.urls import path
# Remove the general 'from . import views' if all views are specifically imported
from .views import (
    ProductStockCheckView, MyProductListView, VendorStatsView,
    CategoryListView, CategoryTreeView, CategoryDetailView, ProductListCreateView, ProductDetailView, VendorProductDetailView,
    BrandListView, ProductReviewListCreateView, ProductReviewDetailView, BrowsingHistoryView
)
# Import the view for vendor orders from the 'orders' app
from orders.views import VendorOrderListView

urlpatterns = [
    # General public/product-related URLs
    path('categories/', CategoryListView.as_view(), name='category-list'),
    path('categories/tree/', CategoryTreeView.as_view(), name='category-tree'),
    path('categories/<slug:slug>/', CategoryDetailView.as_view(), name='category-detail'),
    path('brands/', BrandListView.as_view(), name='brand-list'),
    path('products/', ProductListCreateView.as_view(), name='product-list-create'),
    path('products/<slug:slug>/', ProductDetailView.as_view(), name='product-detail'),
    path('products/stock-check/', ProductStockCheckView.as_view(), name='product-stock-check'),
    path('products/browsing-history/', BrowsingHistoryView.as_view(), name='product-browsing-history'),
    # --- Review endpoints ---
    path('products/<int:product_id>/reviews/', ProductReviewListCreateView.as_view(), name='product-reviews'),
    path('products/<int:product_id>/reviews/<int:pk>/', ProductReviewDetailView.as_view(), name='product-review-detail'),

    # Vendor-specific "my data" URLs
    # These assume this urls.py is included under a prefix like /api/ in the main urls.py
    path('vendors/my/products/', MyProductListView.as_view(), name='my-vendor-products'), # Changed path for consistency
    path('vendors/my/products/<int:pk>/', VendorProductDetailView.as_view(), name='my-vendor-product-detail'), # Added vendor product detail by ID
    path('vendors/my/stats/', VendorStatsView.as_view(), name='my-vendor-stats'),
    path('vendors/my/orders/', VendorOrderListView.as_view(), name='my-vendor-orders'), # Added path for vendor orders
]
