
# products/models.py
from django.db import models
from django.conf import settings
from django.utils.text import slugify
from cloudinary.models import CloudinaryField
from taggit.managers import TaggableManager # <-- Import TaggableManager
from decimal import Decimal # <-- Import Decimal
from django.core.validators import MinValueValidator, MaxValueValidator # <-- Import validators

class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True, blank=True)

    class Meta:
        ordering = ('name',)
        verbose_name = "Category"
        verbose_name_plural = "Categories"

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

# --- NEW: Brand Model ---
class Brand(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True, blank=True)
    # Add other brand fields if needed (e.g., logo, description)

    class Meta:
        ordering = ('name',)
        verbose_name = "Brand"
        verbose_name_plural = "Brands"

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)
# --- END NEW ---

class Product(models.Model):
    vendor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='products'
    )
    category = models.ForeignKey(
        Category,
        related_name='products',
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    # --- NEW: Brand Foreign Key ---
    brand = models.ForeignKey(
        Brand,
        related_name='products',
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    # --- END NEW ---

    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)

    # --- NEW: SKU ---
    sku = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        db_index=True,
        help_text="Stock Keeping Unit - unique identifier for this product within your inventory."
    )
    # Consider adding unique=True or unique_together = ('vendor', 'sku') if needed
    # --- END NEW ---

    price = models.DecimalField(max_digits=10, decimal_places=2)

    # --- NEW: Sale Price ---
    sale_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Optional discounted price. If set, this will be shown instead of the regular price."
    )
    # --- END NEW ---

    stock = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    affiliate_enabled = models.BooleanField(default=False)
    # --- NEW: Affiliate Commission Rate ---
    affiliate_commission_rate = models.DecimalField(
        max_digits=5,  # Allows values up to 999.99% (or 9.9999 if decimal_places=4)
        decimal_places=4, # Store rate like 0.1000 for 10.00%
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal('0.00')), MaxValueValidator(Decimal('1.00'))], # Rate between 0% and 100%
        help_text="Commission rate for affiliates (e.g., 0.10 for 10%). Only applies if 'Affiliate Enabled' is checked."
    )
    # --- END NEW ---

    # --- NEW: Physical Attributes ---
    weight = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Weight in Kilograms (kg). Used for shipping calculations."
    )
    length = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Length in Centimeters (cm). Used for shipping calculations."
    )
    width = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Width in Centimeters (cm). Used for shipping calculations."
    )
    height = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        null=True,
        blank=True,
        help_text="Height in Centimeters (cm). Used for shipping calculations."
    )
    # --- END NEW ---

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # --- NEW: Tags ---
    tags = TaggableManager(blank=True)
    # --- END NEW ---

    class Meta:
        ordering = ('-created_at',)

    def __str__(self):
        return self.title

    # Optional: Add a property to get the effective price (sale or regular)
    @property
    def effective_price(self):
        return self.sale_price if self.sale_price is not None else self.price


class ProductImage(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='images'
    )
    image = CloudinaryField(
        'image',
        folder='product_images',
        overwrite=True,
        resource_type='image'
    )
    alt_text = models.CharField(max_length=255, blank=True, help_text="Description for SEO and accessibility")
    order = models.PositiveIntegerField(default=0, help_text="Order for displaying images (0 is first)")

    class Meta:
        ordering = ['order']

    def __str__(self):
        return f"Image for {self.product.title} (Order: {self.order})"
