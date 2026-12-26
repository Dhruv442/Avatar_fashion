from decimal import Decimal
import pytest
from django.db import IntegrityError, transaction
from rest_framework.test import APIClient
from .models import Category, Product, ProductVariant

pytestmark = pytest.mark.django_db

@pytest.fixture
def tee():
    category = Category.objects.create(name="Men", slug="men")
    product = Product.objects.create(
        category=category, name="Black T-shirt", slug="black-t-shirt", price=Decimal("799.00")
    )
    ProductVariant.objects.create(product=product, sku="BLACK-M", size="M", color="Black", stock=5)
    ProductVariant.objects.create(product=product, sku="BLACK-L", size="L", color="Black", stock=0)
    return product

def test_product_detail_returns_separate_stock(tee):
    result = APIClient().get(f"/api/products/{tee.pk}/")
    assert result.status_code == 200
    assert result.data["price"] == "799.00"
    variants = {v["size"]: v for v in result.data["variants"]}
    assert variants["M"]["stock"] == 5 and variants["M"]["in_stock"] is True
    assert variants["L"]["stock"] == 0 and variants["L"]["in_stock"] is False

def test_inactive_product_is_not_public(tee):
    tee.is_active = False
    tee.save()
    assert APIClient().get(f"/api/products/{tee.pk}/").status_code == 404
    assert APIClient().get("/api/products/").data == []

def test_duplicate_size_color_rejected(tee):
    with pytest.raises(IntegrityError), transaction.atomic():
        ProductVariant.objects.create(product=tee, sku="ANOTHER-M", size="M", color="Black", stock=2)

def test_duplicate_sku_rejected(tee):
    with pytest.raises(IntegrityError), transaction.atomic():
        ProductVariant.objects.create(product=tee, sku="BLACK-M", size="S", color="Black", stock=1)

def test_negative_stock_rejected(tee):
    with pytest.raises(IntegrityError), transaction.atomic():
        ProductVariant.objects.create(product=tee, sku="NEG", size="XS", color="Black", stock=-1)

def test_negative_price_rejected(tee):
    with pytest.raises(IntegrityError), transaction.atomic():
        Product.objects.create(category=tee.category, name="Invalid", slug="invalid", price=Decimal("-1.00"))

def test_public_api_is_read_only(tee):
    assert APIClient().post("/api/products/", {"name": "Unauthorized"}, format="json").status_code == 405
