from django.test import TestCase

# Create your tests here.
import pytest
from django.core.exceptions import ValidationError
from products.models import Category, Product, Brand
from django.contrib.auth import get_user_model

User = get_user_model()

@pytest.mark.django_db
def test_category_slug_created():
    cat = Category.objects.create(name="Ice Cream Machines")
    assert cat.slug == "ice-cream-machines"

@pytest.mark.django_db
def test_product_slug_uniqueness():
    user = User.objects.create(username="vendor")
    p1 = Product.objects.create(vendor=user, title="Gelato Maker", price=100)
    p2 = Product.objects.create(vendor=user, title="Gelato Maker", price=150)
    assert p1.slug == "gelato-maker"
    assert p2.slug.startswith("gelato-maker-")

@pytest.mark.django_db
def test_current_price_prefers_sale_price():
    user = User.objects.create(username="vendor2")
    product = Product.objects.create(vendor=user, title="Mixer", price=200, sale_price=150)
    assert product.current_price == 150

@pytest.mark.django_db
def test_affiliate_rate_validation():
    user = User.objects.create(username="vendor3")
    with pytest.raises(ValidationError):
        p = Product(
            vendor=user,
            title="Invalid Product",
            price=100,
            affiliate_commission_rate=2.0,  # invalid (>1.0)
        )
        p.full_clean()
