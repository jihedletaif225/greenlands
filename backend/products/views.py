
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
from .serializers import ProductSerializer, CategorySerializer, BrandSerializer, ReviewSerializer # <-- Import BrandSerializer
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

    def get_queryset(self):
        # Check if user wants only parent categories
        parent_only = self.request.query_params.get('parent_only', 'false').lower() == 'true'
        
        if parent_only:
            return Category.objects.filter(parent__isnull=True)
        
        # Check if user wants only children of a specific category
        parent_id = self.request.query_params.get('parent_id')
        if parent_id:
            return Category.objects.filter(parent_id=parent_id)
        
        # Default: return all categories
        return Category.objects.all()

class CategoryTreeView(generics.ListAPIView):
    """
    API view to get hierarchical category tree (only parent categories with their children)
    """
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        # Return only parent categories (categories without parents)
        return Category.objects.filter(parent__isnull=True)

class CategoryDetailView(generics.RetrieveAPIView):
    """
    API view to get detailed category information including breadcrumbs
    """
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = 'slug'

    def get_serializer_context(self):
        context = super().get_serializer_context()
        # Add breadcrumbs to context
        category = self.get_object()
        context['breadcrumbs'] = self._get_breadcrumbs(category)
        return context

    def _get_breadcrumbs(self, category):
        """Generate breadcrumb trail for a category"""
        breadcrumbs = []
        current = category
        
        # Build breadcrumbs from current category up to root
        while current:
            breadcrumbs.insert(0, {
                'id': current.id,
                'name': current.name,
                'slug': current.slug
            })
            current = current.parent
        
        return breadcrumbs

    def retrieve(self, request, *args, **kwargs):
        response = super().retrieve(request, *args, **kwargs)
        # Add breadcrumbs to response
        response.data['breadcrumbs'] = self._get_breadcrumbs(self.get_object())
        return response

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
        'category__parent__slug': ['exact'], # Filter by parent category
        'category__children__slug': ['exact'], # Filter by child category
        'brand__slug': ['exact'],
        'affiliate_enabled': ['exact'],
        'is_active': ['exact'], # <-- Added is_active
        'vendor__id': ['exact'],
        'price': ['gte', 'lte', 'exact'], # Example range filters
        'sale_price': ['gte', 'lte', 'exact', 'isnull'], # Example range/null filters
    }
    # --- END UPDATED ---

    def get_queryset(self):
        user = self.request.user

        # Start with the base optimized queryset, without applying visibility filters yet
        queryset = Product.objects.select_related(
            'vendor', 'category', 'brand'
        ).prefetch_related(
            Prefetch('images', queryset=ProductImage.objects.order_by('order')),
            'tags'
        )

        # Handle custom 'tag' query parameter filtering from the frontend
        tag_slug = self.request.query_params.get('tag', None)
        if tag_slug:
            # Using __slug__iexact for case-insensitive match on the tag's slug
            queryset = queryset.filter(tags__slug__iexact=tag_slug)

        # Handle category tree filtering
        category_slug = self.request.query_params.get('category', None)
        if category_slug:
            try:
                category = Category.objects.get(slug=category_slug)
                # Include products from this category and all its descendants
                descendant_ids = [category.id] + [c.id for c in category.get_descendants()]
                queryset = queryset.filter(category_id__in=descendant_ids)
            except Category.DoesNotExist:
                # If category doesn't exist, return empty queryset
                return Product.objects.none()

        # Handle browsing history parameters
        ids_param = self.request.query_params.get('ids', None)
        if ids_param:
            try:
                product_ids = [int(id.strip()) for id in ids_param.split(',') if id.strip().isdigit()]
                if product_ids:
                    queryset = queryset.filter(id__in=product_ids)
            except ValueError:
                return Product.objects.none()

        categories_param = self.request.query_params.get('categories', None)
        if categories_param:
            categories = [cat.strip() for cat in categories_param.split(',') if cat.strip()]
            if categories:
                queryset = queryset.filter(category__name__in=categories)

        # Handle visibility based on user role
        if user.is_authenticated:
            if hasattr(user, 'role') and user.role == 'VENDOR':
                # Vendor sees only their products (active and inactive)
                return queryset.filter(vendor=user)
            elif user.is_staff:
                 # Staff sees all products (active and inactive)
                 return queryset

        # Default for anonymous users and non-vendor/non-staff authenticated users:
        # only show active products.
        return queryset.filter(is_active=True)

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context.update({"request": self.request})
        return context

class ProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsVendorOrReadOnly]
    lookup_field = 'slug' # <-- Change lookup field to slug

    def get_queryset(self):
        user = self.request.user

        # Start with the base optimized queryset
        queryset = Product.objects.select_related(
            'vendor', 'category', 'brand'
        ).prefetch_related(
             Prefetch('images', queryset=ProductImage.objects.order_by('order')),
             'tags'
        )

        # Permission class handles PUT/PATCH/DELETE authorization.
        # This queryset filtering affects GET visibility.
        if user.is_authenticated:
            if hasattr(user, 'role') and user.role == 'VENDOR':
                # Vendor can retrieve their own products (active or inactive)
                return queryset.filter(vendor=user)
            elif user.is_staff:
                # Staff can retrieve any product
                return queryset

        # Default for others: only active products are visible.
        return queryset.filter(is_active=True)

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context.update({"request": self.request})
        return context

class VendorProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Vendor-specific product detail view that uses ID lookup instead of slug."""
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAuthenticated, IsVendorOrReadOnly]
    lookup_field = 'pk'  # Use primary key (ID) instead of slug

    def get_queryset(self):
        user = self.request.user
        
        # Only allow vendors to access their own products
        if not user.is_authenticated or not (hasattr(user, 'role') and user.role == 'VENDOR'):
            return Product.objects.none()

        # Start with the base optimized queryset
        queryset = Product.objects.select_related(
            'vendor', 'category', 'brand'
        ).prefetch_related(
             Prefetch('images', queryset=ProductImage.objects.order_by('order')),
             'tags'
        )

        # Vendor can only access their own products (active or inactive)
        return queryset.filter(vendor=user)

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

from rest_framework import generics, permissions
from .models import Review
from .serializers import ReviewSerializer

class ProductReviewListCreateView(generics.ListCreateAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        product_id = self.kwargs['product_id']
        return Review.objects.filter(product_id=product_id)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user, product_id=self.kwargs['product_id'])

class ProductReviewDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    lookup_url_kwarg = 'review_id'

    def get_queryset(self):
        return Review.objects.filter(product_id=self.kwargs['product_id'])

# --- NEW: Browsing History View ---
class BrowsingHistoryView(generics.ListAPIView):
    """
    API view to get products based on browsing history.
    Returns related products or products from browsing history based on type parameter.
    """
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        type_param = self.request.query_params.get('type', 'history')
        categories = self.request.query_params.get('categories', '').split(',')
        ids = self.request.query_params.get('ids', '').split(',')
        exclude_id = self.request.query_params.get('excludeId', '')

        # Start with base queryset
        queryset = Product.objects.select_related(
            'vendor', 'category', 'brand'
        ).prefetch_related(
            Prefetch('images', queryset=ProductImage.objects.order_by('order')),
            'tags'
        ).filter(is_active=True)

        if type_param == 'related':
            # Return products from the same categories as browsing history
            if categories and categories[0]:  # Check if categories is not empty
                # Filter by categories from browsing history
                queryset = queryset.filter(category__name__in=categories)
        elif type_param == 'history':
            # Return products from browsing history IDs
            if ids and ids[0]:  # Check if ids is not empty
                # Convert string IDs to integers and filter
                try:
                    product_ids = [int(id) for id in ids if id.isdigit()]
                    queryset = queryset.filter(id__in=product_ids)
                except ValueError:
                    return Product.objects.none()

        # Exclude specific product if excludeId is provided
        if exclude_id and exclude_id.isdigit():
            queryset = queryset.exclude(id=int(exclude_id))

        # Limit results to 10 products
        return queryset[:10]
# --- END NEW ---