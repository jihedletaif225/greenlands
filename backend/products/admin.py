
# products/admin.py
from django.contrib import admin
from django.utils.html import format_html
from django import forms
from taggit.models import Tag
from .models import Category, Product, ProductImage, Brand, Review, Color, Size # <-- Import Color and Size

from import_export.admin import ImportExportModelAdmin

class CategoryAdmin(ImportExportModelAdmin, admin.ModelAdmin):
    prepopulated_fields = {"slug": ("name",)}
    fields = ['name', 'slug', 'image']

admin.site.register(Category, CategoryAdmin)

@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug')
    prepopulated_fields = {'slug': ('name',)}
    readonly_fields = ('slug',)

# ✨ New Admin for Colors
@admin.register(Color)
class ColorAdmin(admin.ModelAdmin):
    list_display = ('name', 'hex_code')
    search_fields = ('name',)

# ✨ New Admin for Sizes
@admin.register(Size)
class SizeAdmin(admin.ModelAdmin):
    list_display = ('name', 'abbreviation')
    search_fields = ('name', 'abbreviation')

class ProductAdminForm(forms.ModelForm):
    """
    Custom form for the Product admin to use a better widget for many-to-many fields.
    """
    tags = forms.ModelMultipleChoiceField(
        queryset=Tag.objects.all(),
        widget=admin.widgets.FilteredSelectMultiple('Tags', is_stacked=False),
        required=False
    )
    # ✨ Use FilteredSelectMultiple for colors and sizes
    colors = forms.ModelMultipleChoiceField(
        queryset=Color.objects.all(),
        widget=admin.widgets.FilteredSelectMultiple('Colors', is_stacked=False),
        required=False
    )
    sizes = forms.ModelMultipleChoiceField(
        queryset=Size.objects.all(),
        widget=admin.widgets.FilteredSelectMultiple('Sizes', is_stacked=False),
        required=False
    )

    class Meta:
        model = Product
        fields = '__all__'

class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1
    fields = ('image', 'alt_text', 'order', 'image_preview')
    readonly_fields = ('image_preview',)
    ordering = ('order',)

    def image_preview(self, obj):
        if obj.image and hasattr(obj.image, 'url'):
            return format_html(f'<img src="{obj.image.url}" style="max-width: 100px; max-height: 100px;" />')
        return "(No image)"
    image_preview.short_description = 'Image Preview'

class ReviewInline(admin.TabularInline):
    model = Review
    extra = 0
    fields = ('user', 'rating', 'title', 'comment', 'is_verified_purchase', 'created_at')
    readonly_fields = ('user', 'created_at', 'is_verified_purchase')

@admin.register(Product)
class ProductAdmin(ImportExportModelAdmin, admin.ModelAdmin):
    form = ProductAdminForm
    list_display = (
        'title', 'sku', 'vendor', 'category', 'brand',
        'price', 'stock', 'is_active', 'created_at'
    )
    list_filter = ('category', 'brand', 'is_active', 'colors', 'sizes', 'created_at')
    search_fields = (
        'title', 'sku', 'vendor__email', 'category__name', 'brand__name'
    )
    inlines = [ProductImageInline, ReviewInline]
    prepopulated_fields = {'slug': ('title',)} # Use title for slug generation

    fieldsets = (
        (None, {
            'fields': ('vendor', 'title', 'slug', 'sku', 'description', 'tags')
        }),
        ('Categorization', {
            'fields': ('category', 'brand')
        }),
        # ✨ Added Variations section
        ('Variations', {
            'fields': ('colors', 'sizes')
        }),
        ('Pricing & Status', {
            'fields': ('price', 'sale_price', 'is_active')
        }),
        ('Inventory & Shipping', {
            'fields': ('stock', 'weight', 'length', 'width', 'height')
        }),
        ('Affiliate Marketing', {
            'fields': ('affiliate_enabled', 'affiliate_commission_rate'),
            'classes': ('collapse',)
        }),
    )
    readonly_fields = ('created_at', 'updated_at')

@admin.register(ProductImage)
class ProductImageAdmin(admin.ModelAdmin):
    list_display = ('product', 'alt_text', 'order', 'image_preview')
    list_filter = ('product__category', 'product__brand')
    search_fields = ('product__title', 'alt_text')
    readonly_fields = ('image_preview',)

    def image_preview(self, obj):
        if obj.image and hasattr(obj.image, 'url'):
            return format_html(f'<img src="{obj.image.url}" style="max-width: 100px; max-height: 100px;" />')
        return "(No image)"
    image_preview.short_description = 'Image Preview'

@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ('product', 'user', 'rating', 'title', 'is_verified_purchase', 'created_at')
    list_filter = ('rating', 'is_verified_purchase', 'created_at')
    search_fields = ('product__title', 'user__username', 'title', 'comment')
    readonly_fields = ('created_at', 'updated_at', 'user', 'product')
    fieldsets = (
        (None, {
            'fields': ('product', 'user', 'rating', 'title', 'comment', 'is_verified_purchase')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )