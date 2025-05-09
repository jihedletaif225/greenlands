# products/admin.py
from django.contrib import admin
from .models import Category, Product, ProductImage, Brand # <-- Import Brand

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug')
    prepopulated_fields = {'slug': ('name',)}

# --- NEW: Brand Admin ---
@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug')
    prepopulated_fields = {'slug': ('name',)}
# --- END NEW ---

class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1
    fields = ('image', 'alt_text', 'order')
    # readonly_fields = ('image_preview',) # Optional

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    # --- UPDATED: list_display, list_filter, search_fields ---
    list_display = (
        'title', 'sku', 'vendor', 'category', 'brand', # <-- Added sku, brand
        'price', 'sale_price', 'stock', # <-- Added sale_price
        'is_active', 'affiliate_enabled', 'affiliate_commission_rate', 'created_at' # <-- Added commission rate
    )
    list_filter = ('category', 'brand', 'vendor', 'is_active', 'affiliate_enabled', 'created_at') # <-- Added brand, is_active
    search_fields = ( # <-- Added commission rate
        'title', 'description', 'sku', # <-- Added sku
        'vendor__email', 'category__name', 'brand__name' # <-- Added brand__name
    )
    # --- END UPDATED ---

    inlines = [ProductImageInline]

    # --- NEW: Fieldsets for better organization ---
    fieldsets = (
        (None, {
            'fields': ('vendor', 'title', 'sku', 'description', 'tags') # Added sku, tags
        }),
        ('Categorization', {
            'fields': ('category', 'brand') # Added brand
        }),
        ('Pricing & Status', {
            'fields': ('price', 'sale_price', 'is_active', 'affiliate_enabled', 'affiliate_commission_rate') # Added commission rate
        }),
        ('Inventory & Shipping', {
            'fields': ('stock', 'weight', 'length', 'width', 'height') # Added physical attributes
        }),
    )
    # Make vendor read-only if needed after creation
    # readonly_fields = ('vendor',)
    # --- END NEW ---

@admin.register(ProductImage)
class ProductImageAdmin(admin.ModelAdmin):
    list_display = ('product', 'alt_text', 'order')
    list_filter = ('product__category', 'product__brand') 
    search_fields = ('product__title', 'alt_text')
