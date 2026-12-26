from decimal import Decimal
import pytest
from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from rest_framework.test import APIClient
from catalog.models import Category, Product, ProductVariant
from .models import CartItem

pytestmark = pytest.mark.django_db

@pytest.fixture
def users():
    return [get_user_model().objects.create_user(username=name) for name in ("alpha", "bravo")]

@pytest.fixture
def variant():
    category = Category.objects.create(name="Men",slug="men")
    product = Product.objects.create(category=category, name="Tee", slug="tee", price=Decimal("799.00"))
    return ProductVariant.objects.create(product=product,sku="TEE-M",size="M",color="Black",stock=3)

def client_for(user, csrf=False):
    client = APIClient(enforce_csrf_checks=csrf)
    client.force_login(user)
    return client

def add(client, variant, quantity=1, **opts):
    return client.post("/api/cart/items/", {"variant_id":variant.pk,"quantity":quantity, "unit_price":"1.00"}, format="json", **opts)

def test_anonymous_cart_rejected(variant):
    client = APIClient()
    assert client.get("/api/cart/").status_code == 403
    assert add(client, variant).status_code == 403

def test_cart_is_persisted_and_price_is_server_calculated(users,variant):
    client=client_for(users[0])
    result=add(client,variant,2)
    assert result.status_code==201
    assert result.data["subtotal"]=="1598.00"
    assert result.data["items"][0]["unit_price"]=="799.00"
    assert client.get("/api/cart/").data==result.data
    assert client_for(users[0]).get("/api/cart/").data["item_count"]==2
    variant.refresh_from_db()
    assert variant.stock==3

def test_repeat_add_merges_same_sku(users,variant):
    client=client_for(users[0])
    assert add(client,variant).status_code==201
    assert add(client,variant).status_code==200
    result=client.get("/api/cart/").data
    assert len(result["items"])==1 and result["item_count"]==2

def test_stock_limit_and_invalid_quantity(users,variant):
    client=client_for(users[0])
    assert add(client,variant,4).status_code==409
    assert add(client,variant,0).status_code==400
    assert add(client,variant,101).status_code==400
    assert CartItem.objects.count()==0

def test_customer_isolation(users,variant):
    a,b=[client_for(user) for user in users]
    item=add(a,variant).data["items"][0]
    assert b.get("/api/cart/").data["items"]==[]
    path=f"/api/cart/items/{item['id']}/"
    assert b.patch(path,{"quantity":2},format="json").status_code==404
    assert b.delete(path).status_code==404
    assert a.get("/api/cart/").data["item_count"]==1

def test_update_remove_and_new_total(users,variant):
    client=client_for(users[0])
    item=add(client,variant).data["items"][0]
    url=f"/api/cart/items/{item['id']}/"
    updated=client.patch(url,{"quantity":3},format="json")
    assert updated.status_code==200 and updated.data["subtotal"]=="2397.00"
    assert client.patch(url,{"quantity":4},format="json").status_code==409
    result=client.delete(url)
    assert result.status_code==200 and result.data=={"items":[],"item_count":0,"subtotal":"0.00"}

def test_stale_stock_detected(users,variant):
    client=client_for(users[0])
    add(client,variant,2)
    variant.stock=1;variant.save()
    assert client.get("/api/cart/").data["items"][0]["available"] is False

def test_inactive_product_rejected(users,variant):
    variant.product.is_active=False;variant.product.save()
    assert add(client_for(users[0]),variant).status_code==409

def test_session_mutation_requires_csrf(users,variant):
    client=client_for(users[0],csrf=True)
    csrf=client.get("/api/auth/session/").json()["csrfToken"]
    assert add(client,variant).status_code==403
    assert add(client,variant,HTTP_X_CSRFTOKEN=csrf).status_code==201

def test_duplicate_customer_variant_constraint(users,variant):
    CartItem.objects.create(customer=users[0],variant=variant)
    with pytest.raises(IntegrityError),transaction.atomic():
        CartItem.objects.create(customer=users[0],variant=variant)
