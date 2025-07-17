
# products/serializers.py
from rest_framework import serializers
from django.db import transaction, models
from django.contrib.auth import get_user_model
from .models import Category, Product, ProductImage, Brand, Size, Color # <-- Import Brand, Size, Color
from django.core.files.uploadedfile import InMemoryUploadedFile
from taggit.serializers import (TagListSerializerField, TaggitSerializer) # <-- Import Taggit serializers
from django.db.models import Avg

User = get_user_model()

class CategorySerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    children = serializers.SerializerMethodField()
    parent = serializers.SerializerMethodField()
    is_parent = serializers.ReadOnlyField()
    is_child = serializers.ReadOnlyField()

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'image_url', 'parent', 'children', 'is_parent', 'is_child']

    def get_image_url(self, obj):
        # CloudinaryField provides a `url` attribute
        if obj.image and hasattr(obj.image, 'url'):
            return obj.image.url
        return None

    def get_children(self, obj):
        """Return nested children categories"""
        children = obj.children.all()
        return CategorySerializer(children, many=True, context=self.context).data

    def get_parent(self, obj):
        """Return parent category info"""
        if obj.parent:
            return {
                'id': obj.parent.id,
                'name': obj.parent.name,
                'slug': obj.parent.slug
            }
        return None

# --- NEW: Brand Serializer ---
class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ['id', 'name', 'slug']
# --- END NEW ---

class ProductImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ['id', 'image', 'image_url', 'alt_text', 'order']
        read_only_fields = ['image_url'] # image field itself is handled by CloudinaryField

    def get_image_url(self, obj):
        # CloudinaryField provides a `url` attribute
        if obj.image and hasattr(obj.image, 'url'):
            return obj.image.url
        return None

# Use TaggitSerializer mixin if you need tag-related operations within the serializer itself,
# otherwise TagListSerializerField is often sufficient for handling tags as a list.
class ProductSerializer(TaggitSerializer, serializers.ModelSerializer): # <-- Inherit from TaggitSerializer
    # Read-only representations
    images = ProductImageSerializer(many=True, read_only=True)
    category = CategorySerializer(read_only=True)
    brand = BrandSerializer(read_only=True) # <-- Add Brand read-only serializer

    # Write-only fields for relationships
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(), source='category', write_only=True, required=False, allow_null=True
    )
    brand_id = serializers.PrimaryKeyRelatedField( # <-- Add Brand write-only field
        queryset=Brand.objects.all(), source='brand', write_only=True, required=False, allow_null=True
    )

    # Tags field
    tags = TagListSerializerField(required=False) # <-- Add Tags field
    avg_rating = serializers.SerializerMethodField()
    reviews_count = serializers.SerializerMethodField()
    current_price = serializers.SerializerMethodField() # <-- Add current price field (industry standard)
    effective_price = serializers.SerializerMethodField()

    # Add SerializerMethodField for colors and sizes to return names instead of IDs
    colors = serializers.SerializerMethodField()
    sizes = serializers.SerializerMethodField()

    # Add write-only fields for colors and sizes that accept IDs
    colors_ids = serializers.PrimaryKeyRelatedField(
        queryset=Color.objects.all(), 
        source='colors', 
        write_only=True, 
        required=False, 
        many=True
    )
    sizes_ids = serializers.PrimaryKeyRelatedField(
        queryset=Size.objects.all(), 
        source='sizes', 
        write_only=True, 
        required=False, 
        many=True
    )

    class Meta:
        model = Product
        fields = [
            'id', 'vendor', 'title', 'slug', 'description',
            'sku', # <-- Add sku
            'price', 'sale_price', 'current_price', 'effective_price', # <-- Add current_price (industry standard)
            'stock', 'is_active', 'affiliate_enabled',
            'weight', 'length', 'width', 'height', # <-- Add physical attributes
            'category', 'category_id',
            'brand', 'brand_id', # <-- Add brand fields
            'images',
            'tags', # <-- Add tags
            'created_at', 'updated_at', # <-- Add missing comma
            'affiliate_commission_rate', # <-- Add commission rate
            'sizes', 'sizes_ids',
            'colors', 'colors_ids',
            'avg_rating',      
            'reviews_count',   
        ]
        read_only_fields = [
            'id', 'vendor', 'created_at', 'updated_at',
            'images', 'category', 'brand', 'slug',
        ]

    def get_colors(self, obj):
        """Return color names instead of IDs"""
        return [color.name for color in obj.colors.all()]

    def get_sizes(self, obj):
        """Return size names instead of IDs"""
        return [size.name for size in obj.sizes.all()]

    def get_avg_rating(self, obj):
        # The 'or 0' handles cases where there are no reviews
        return obj.reviews.aggregate(avg=Avg('rating'))['avg'] or 0

    # Method to get the number of reviews
    def get_reviews_count(self, obj):
        return obj.reviews.count()

    # Method to get the current price (sale price if available, otherwise regular price)
    def get_current_price(self, obj):
        """Returns the price customers should pay (industry standard naming)"""
        return obj.current_price
    
    # Method to get the effective price (sale price if available, otherwise regular price)
    def get_effective_price(self, obj):
        """Backward compatibility method"""
        return obj.effective_price


    def _create_product_images(self, product_instance, image_files, starting_order=0):
        # ... (keep existing helper function as is) ...
        print(f"--- _create_product_images (Product ID: {product_instance.id}, Start Order: {starting_order}) ---")
        print(f"Number of files received: {len(image_files)}")
        created_images = []
        # Ensure image_files is a list of actual file objects
        valid_files = [f for f in image_files if isinstance(f, InMemoryUploadedFile)]
        if len(valid_files) != len(image_files):
             print(f"WARNING: Some items in image_files were not valid file objects.")

        for index, img_file in enumerate(valid_files):
            print(f"Processing file {index}: {img_file.name}, size: {img_file.size}, type: {img_file.content_type}")
            try:
                pi = ProductImage.objects.create(
                    product=product_instance,
                    image=img_file,
                    alt_text=f"Image {starting_order + index + 1} for {product_instance.title}",
                    order=starting_order + index # Assign incremental order
                )
                print(f"Successfully created ProductImage object (ID: {pi.id}). Order: {pi.order}. Image field value: '{pi.image}'")
                if not pi.image:
                     print(f"WARNING: ProductImage {pi.id} created, but 'image' field is empty!")
                else:
                    created_images.append(pi)
            except Exception as img_exc:
                print(f"ERROR creating ProductImage for file {index} ('{img_file.name}'): {img_exc}")
                import traceback
                traceback.print_exc()
                # Decide if you want to raise or just log and continue
                # raise img_exc # This would rollback the transaction
        print(f"--- Finished _create_product_images. Created {len(created_images)} images. ---")
        return created_images


    def create(self, validated_data):
        print("--- ProductSerializer.create ---")
        # Pop relationship IDs and tags before creating the Product instance
        category_id = validated_data.pop('category_id', None) # Already handled, keep
        brand_id = validated_data.pop('brand_id', None) # <-- Handle brand_id
        tags = validated_data.pop('tags', None) # <-- Handle tags
        sizes = validated_data.pop('sizes_ids', None) # <-- Handle sizes
        colors = validated_data.pop('colors_ids', None) # <-- Handle colors

        # Get image files
        image_files = self.context['request'].FILES.getlist('new_images')
        print(f"Files retrieved via getlist('new_images'): {len(image_files)}")

        # Assign vendor
        vendor = self.context['request'].user
        validated_data['vendor'] = vendor

        # Handle boolean fields (keep existing logic)
        if 'is_active' in validated_data:
            validated_data['is_active'] = str(validated_data['is_active']).lower() == 'true'
        if 'affiliate_enabled' in validated_data:
             validated_data['affiliate_enabled'] = str(validated_data['affiliate_enabled']).lower() == 'true'

        # Ensure commission rate is None if affiliate is not enabled
        if not validated_data.get('affiliate_enabled', False): # Check the potentially updated value
            validated_data['affiliate_commission_rate'] = None


        product = None
        try:
            with transaction.atomic():
                print("Creating Product instance...")
                # Set category and brand directly if IDs were provided
                if category_id:
                    validated_data['category'] = Category.objects.get(id=category_id)
                if brand_id:
                    validated_data['brand'] = Brand.objects.get(id=brand_id) # <-- Assign brand object

                product = Product.objects.create(**validated_data)
                print(f"Product instance created with ID: {product.id}")

                # Handle tags after product creation
                if tags is not None: # Check if tags were provided
                    product.tags.set(tags) # Use set() for TaggableManager
                    print(f"Set tags for product {product.id}: {tags}")

                # Handle sizes after product creation
                if sizes is not None:
                    product.sizes.set(sizes) # Use set() for many-to-many
                    print(f"Set sizes for product {product.id}: {sizes}")

                # Handle colors after product creation
                if colors is not None:
                    product.colors.set(colors) # Use set() for many-to-many
                    print(f"Set colors for product {product.id}: {colors}")

                # Handle images (keep existing logic)
                if image_files:
                     print("Calling _create_product_images...")
                     self._create_product_images(product, image_files, starting_order=0)
                else:
                     print("No image files found to create.")

            print(f"--- Successfully finished ProductSerializer.create for Product ID: {product.id} ---")
            product.refresh_from_db()
            return product
        except Category.DoesNotExist:
             raise serializers.ValidationError({'category_id': f'Invalid category ID provided.'})
        except Brand.DoesNotExist: # <-- Add Brand exception handling
             raise serializers.ValidationError({'brand_id': f'Invalid brand ID provided.'})
        except Exception as e:
            print(f"--- ERROR in ProductSerializer.create Transaction: {e} ---")
            import traceback
            traceback.print_exc()
            raise

    def update(self, instance, validated_data):
        print(f"--- ProductSerializer.update (Product ID: {instance.id}) ---")
        print(f"Validated data: {validated_data}")
        request = self.context['request']
        print(f"Request FILES: {request.FILES}")
        print(f"Request POST data: {request.POST}")

        # Pop tags before super().update()
        tags = validated_data.pop('tags', None)
        sizes = validated_data.pop('sizes_ids', None) # <-- Handle sizes
        colors = validated_data.pop('colors_ids', None) # <-- Handle colors

        # Handle Category and Brand Update (similar logic)
        category_id_sentinel = object()
        category_id = validated_data.pop('category_id', category_id_sentinel)
        if category_id is not category_id_sentinel:
            if category_id is None:
                instance.category = None
                print("Setting category to NULL")
            else:
                try:
                    instance.category = Category.objects.get(id=category_id)
                    print(f"Setting category to: {instance.category.name}")
                except Category.DoesNotExist:
                    raise serializers.ValidationError({'category_id': f'Invalid category ID: {category_id}'})

        brand_id_sentinel = object()
        brand_id = validated_data.pop('brand_id', brand_id_sentinel) # <-- Handle brand_id
        if brand_id is not brand_id_sentinel:
            if brand_id is None:
                instance.brand = None
                print("Setting brand to NULL")
            else:
                try:
                    instance.brand = Brand.objects.get(id=brand_id) # <-- Assign brand object
                    print(f"Setting brand to: {instance.brand.name}")
                except Brand.DoesNotExist:
                    raise serializers.ValidationError({'brand_id': f'Invalid brand ID: {brand_id}'})

        # Handle boolean fields (keep existing logic)
        if 'is_active' in validated_data:
             validated_data['is_active'] = str(validated_data.get('is_active')).lower() == 'true'
        if 'affiliate_enabled' in validated_data:
             validated_data['affiliate_enabled'] = str(validated_data.get('affiliate_enabled')).lower() == 'true'

        # Ensure commission rate is None if affiliate is being disabled
        # Check the incoming value for affiliate_enabled
        if 'affiliate_enabled' in validated_data and not validated_data['affiliate_enabled']:
            validated_data['affiliate_commission_rate'] = None

        # Image Handling (keep existing logic)
        try:
            with transaction.atomic():
                # 1. Handle Deletions (keep existing logic)
                deleted_ids_str = request.POST.getlist('deleted_image_ids')
                # ... (deletion logic remains the same) ...
                deleted_ids = []
                if deleted_ids_str:
                    try:
                        deleted_ids = [int(id_str) for id_str in deleted_ids_str if id_str.isdigit()]
                        print(f"Attempting to delete image IDs: {deleted_ids}")
                        if deleted_ids:
                            # Delete only the specified images belonging to this product
                            deleted_count, _ = ProductImage.objects.filter(
                                product=instance,
                                id__in=deleted_ids
                            ).delete()
                            print(f"Deleted {deleted_count} images.")
                        else:
                            print("No valid numeric IDs found in deleted_image_ids.")
                    except ValueError:
                        print("Error converting deleted_image_ids to integers.")

                # 2. Handle Additions (keep existing logic)
                new_image_files = request.FILES.getlist('new_images')
                # ... (addition logic remains the same) ...
                if new_image_files:
                    print("New images found. Appending new images.")
                    # Determine the next order number
                    last_image = instance.images.order_by('-order').first()
                    next_order = (last_image.order + 1) if last_image else 0
                    print(f"Starting order for new images: {next_order}")
                    self._create_product_images(instance, new_image_files, starting_order=next_order)
                else:
                    print("No new image files uploaded.")


                # 3. Update other Product fields using super().update()
                # This now includes sku, sale_price, weight, dimensions etc.
                print("Updating other product fields...")
                instance = super().update(instance, validated_data)

                # Re-check and nullify commission rate if affiliate_enabled ended up false
                # (e.g., if it wasn't in validated_data but was already false on instance)
                if not instance.affiliate_enabled and instance.affiliate_commission_rate is not None:
                    instance.affiliate_commission_rate = None

                # 4. Update Tags after instance is saved
                if tags is not None: # Check if tags were provided in the update request
                    instance.tags.set(tags) # Use set() for TaggableManager
                    print(f"Updated tags for product {instance.id}: {tags}")

                # 5. Update Sizes after instance is saved
                if sizes is not None:
                    instance.sizes.set(sizes) # Use set() for many-to-many
                    print(f"Updated sizes for product {instance.id}: {sizes}")

                # 6. Update Colors after instance is saved
                if colors is not None:
                    instance.colors.set(colors) # Use set() for many-to-many
                    print(f"Updated colors for product {instance.id}: {colors}")

        except Exception as e:
            print(f"--- ERROR in ProductSerializer.update Transaction: {e} ---")
            import traceback
            traceback.print_exc()
            raise

        print(f"--- Finished ProductSerializer.update for Product ID: {instance.id} ---")
        instance.refresh_from_db()
        return instance
    
    

from .models import Review

class ReviewSerializer(serializers.ModelSerializer):
    user = serializers.StringRelatedField(read_only=True)  # or a nested serializer

    class Meta:
        model = Review
        fields = ['id', 'product', 'user', 'rating', 'title', 'comment', 'created_at', 'updated_at', 'is_verified_purchase']
        read_only_fields = ['id', 'user', 'created_at', 'updated_at']