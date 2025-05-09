
# products/views.py
from rest_framework import generics, permissions, filters, status
from rest_framework.pagination import PageNumberPagination # <-- Import pagination
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db.models import Prefetch, Sum, Count, Q, F, DecimalField, OuterRef, Subquery # Added OuterRef, Subquery
from django.db.models.functions import Coalesce
from decimal import Decimal

try:
    from orders.models import Order, OrderItem
    ORDERS_APP_EXISTS = True
except ImportError:
    ORDERS_APP_EXISTS = False
    class Order: pass
    class OrderItem: pass

from .models import Product, Category, ProductImage, Brand # <-- Import Brand
from .serializers import ProductSerializer, CategorySerializer, BrandSerializer # <-- Import BrandSerializer
from .permissions import IsVendorOrReadOnly

# --- NEW: Brand List View ---
class BrandListView(generics.ListAPIView):
    """
    API view to list all brands. Publicly accessible.
    """
    queryset = Brand.objects.all()
    serializer_class = BrandSerializer
    permission_classes = [permissions.AllowAny]
# --- END NEW ---

class CategoryListView(generics.ListAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]

# --- Optional: Define a standard pagination class ---
class StandardResultsSetPagination(PageNumberPagination):
    page_size = 12 # Default items per page
    page_size_query_param = 'page_size' # Allow client to request a different page size
    max_page_size = 100 # Maximum page size allowed

class ProductListCreateView(generics.ListCreateAPIView):
    serializer_class = ProductSerializer
    pagination_class = StandardResultsSetPagination # <-- Enable pagination here
    filter_backends = [filters.SearchFilter, filters.OrderingFilter, DjangoFilterBackend]
    # --- UPDATED: Search, Ordering, Filterset Fields ---
    search_fields = [
        'title', 'description', 'sku', # <-- Added sku
        'category__name', 'brand__name', # <-- Added brand__name
        'vendor__first_name', 'vendor__last_name',
        'tags__name' # <-- Added tags__name (requires django-filter setup for advanced tag filtering)
    ]
    ordering_fields = [
        'price', 'sale_price', # <-- Added sale_price
        'created_at', 'title', 'stock',
        'weight' # <-- Added weight
    ]
    ordering = ['-created_at']
    filterset_fields = { # Using dictionary for more control if needed later
        'category__slug': ['exact'],
        # 'category': ['exact'],
        'brand__slug': ['exact'],
        # 'brand': ['exact'],
          # <-- Added brand__slug
        'affiliate_enabled': ['exact'],
        'is_active': ['exact'], # <-- Added is_active
        'vendor__id': ['exact'],
        'price': ['gte', 'lte', 'exact'], # Example range filters
        'sale_price': ['gte', 'lte', 'exact', 'isnull'], # Example range/null filters
    }
    # --- END UPDATED ---

    def get_queryset(self):
        user = self.request.user
        # --- UPDATED: Queryset Optimization ---
        base_queryset = Product.objects.select_related(
            'vendor', 'category', 'brand' # <-- Added brand
        ).prefetch_related(
            Prefetch('images', queryset=ProductImage.objects.order_by('order')),
            'tags' # <-- Added tags prefetch
        ).filter(is_active=True) # Generally only show active products in public lists

        # Add annotation for effective price if needed for sorting/filtering directly
        # base_queryset = base_queryset.annotate(
        #     effective_price=Coalesce('sale_price', 'price')
        # )
        # --- END UPDATED ---

        if user.is_authenticated:
            if hasattr(user, 'role') and user.role == 'VENDOR':
                # Vendor sees only their products (active and inactive)
                # Remove the is_active filter for vendors viewing their own list
                return base_queryset.filter(vendor=user).all() # Use .all() to override previous filter
            elif user.is_staff:
                 # Staff sees all products (active and inactive)
                 return base_queryset.all() # Use .all() to override previous filter
            else:
                 # Other authenticated users see only active products
                 return base_queryset # Keep is_active=True filter
        else:
            # Anonymous users see only active products
            return base_queryset # Keep is_active=True filter

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context.update({"request": self.request})
        return context

class ProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsVendorOrReadOnly]
    lookup_field = 'pk'

    def get_queryset(self):
        user = self.request.user
        # --- UPDATED: Queryset Optimization ---
        base_queryset = Product.objects.select_related(
            'vendor', 'category', 'brand' # <-- Added brand
        ).prefetch_related(
             Prefetch('images', queryset=ProductImage.objects.order_by('order')),
             'tags' # <-- Added tags prefetch
        )
        # --- END UPDATED ---

        # Permission class handles PUT/PATCH/DELETE authorization.
        # Queryset filtering affects GET visibility.
        if user.is_authenticated:
            if hasattr(user, 'role') and user.role == 'VENDOR':
                # Vendor can retrieve their own products (active or inactive)
                return base_queryset.filter(vendor=user)
            elif user.is_staff:
                # Staff can retrieve any product
                return base_queryset.all()
            else:
                 # Other authenticated users can retrieve any *active* product
                 return base_queryset.filter(is_active=True)
        else:
             # Anonymous users can retrieve any *active* product
             return base_queryset.filter(is_active=True)

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context.update({"request": self.request})
        return context

# --- ProductStockCheckView remains the same ---
class ProductStockCheckView(APIView):
    permission_classes = [permissions.AllowAny]
    def post(self, request, *args, **kwargs):
        # ... (keep existing logic) ...
        product_ids = request.data.get('product_ids', [])
        if not isinstance(product_ids, list):
            return Response({"detail": "Invalid input: 'product_ids' must be a list of integers."}, status=status.HTTP_400_BAD_REQUEST)
        valid_product_ids = [int(pid) for pid in product_ids if isinstance(pid, (int, str)) and str(pid).isdigit() and int(pid) > 0]
        if not valid_product_ids:
            return Response({"stock_levels": {}}, status=status.HTTP_200_OK)
        stock_data = Product.objects.filter(id__in=valid_product_ids).values_list('id', 'stock')
        stock_levels_dict = {str(item_id): stock_level for item_id, stock_level in stock_data}
        return Response({"stock_levels": stock_levels_dict}, status=status.HTTP_200_OK)


class MyProductListView(generics.ListAPIView):
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAuthenticated, IsVendorOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter, DjangoFilterBackend] # <-- Added DjangoFilterBackend
    # --- UPDATED: Search, Ordering, Filterset Fields ---
    search_fields = [
        'title', 'description', 'sku', # <-- Added sku
        'category__name', 'brand__name', # <-- Added brand__name
        'tags__name' # <-- Added tags__name
    ]
    ordering_fields = [
        'price', 'sale_price', # <-- Added sale_price
        'created_at', 'title', 'stock', 'is_active', # <-- Added is_active
        'weight' # <-- Added weight
    ]
    ordering = ['-created_at']
    filterset_fields = { # Allow filtering vendor's own list
        'category__slug': ['exact'],
        'brand__slug': ['exact'], # <-- Added brand__slug
        'is_active': ['exact'], # <-- Added is_active
        'tags__name': ['icontains'], # Example tag filtering
    }
    # --- END UPDATED ---

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated or not (hasattr(user, 'role') and user.role == 'VENDOR'):
             return Product.objects.none()

        # --- UPDATED: Queryset Optimization ---
        return Product.objects.filter(vendor=user).select_related(
            'category', 'brand' # <-- Added brand
        ).prefetch_related(
            Prefetch('images', queryset=ProductImage.objects.order_by('order')),
            'tags' # <-- Added tags prefetch
        )
        # --- END UPDATED ---

# --- VendorStatsView remains the same ---
class VendorStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsVendorOrReadOnly]
    def get(self, request, *args, **kwargs):
        # ... (keep existing logic) ...
        vendor = request.user
        if not ORDERS_APP_EXISTS:
            return Response({"warning": "Orders app not found...", "totalSales": 0, "pendingOrders": 0, "itemsSold": 0,}, status=status.HTTP_200_OK)
        pending_statuses = ['PENDING', 'PROCESSING', 'PAID'] # Include PAID as pending shipment
        sold_statuses = ['SHIPPED', 'DELIVERED'] # Only count fully shipped/delivered as "sold" for stats
        try:
            vendor_order_items = OrderItem.objects.filter(product__vendor=vendor)
            total_sales_agg = vendor_order_items.filter(order__status__in=sold_statuses).aggregate(total=Coalesce(Sum(F('price') * F('quantity'), output_field=DecimalField()), Decimal(0.00)))
            total_sales = total_sales_agg['total']
            pending_orders_count = Order.objects.filter(items__product__vendor=vendor, status__in=pending_statuses).distinct().count()
            items_sold_agg = vendor_order_items.filter(order__status__in=sold_statuses).aggregate(total_quantity=Coalesce(Sum('quantity'), 0))
            items_sold = items_sold_agg['total_quantity']
            stats_data = {"totalSales": total_sales, "pendingOrders": pending_orders_count, "itemsSold": items_sold,}
            return Response(stats_data, status=status.HTTP_200_OK)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error calculating vendor stats for {vendor.username}: {e}", exc_info=True)
            return Response({"detail": "An error occurred while calculating statistics."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
