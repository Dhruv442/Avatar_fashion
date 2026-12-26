"""An authenticated cart is an intention to buy, not a reservation."""
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from django.shortcuts import get_object_or_404
from rest_framework.authentication import SessionAuthentication
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from catalog.models import ProductVariant
from .models import CartItem
from .serializers import AddItemSerializer, QuantitySerializer

def money(value):
    return f"{value:.2f}"

def cart_payload(user):
    items = CartItem.objects.filter(customer=user).select_related("variant__product")
    lines = []
    total = Decimal("0.00")
    count = 0
    for item in items:
        variant, product = item.variant, item.variant.product
        line_total = product.price * item.quantity
        total += line_total
        count += item.quantity
        lines.append({
            "id": item.pk,
            "product": {"id": product.pk, "name": product.name, "slug": product.slug},
            "variant": {"id": variant.pk, "sku": variant.sku, "size": variant.size,
                        "color": variant.color, "stock": variant.stock,
                        "in_stock": variant.in_stock},
            "quantity": item.quantity,
            "unit_price": money(product.price),
            "line_total": money(line_total),
            "available": product.is_active and variant.stock >= item.quantity,
        })
    return {"items": lines, "item_count": count, "subtotal": money(total)}

def lock_customer(user):
    # Serialize simultaneous mutations of one customer's cart on PostgreSQL.
    # Stock isn't decremented here; checkout will lock and recheck it later.
    return get_user_model().objects.select_for_update().only("pk").get(pk=user.pk)

def stock_error(variant, quantity):
    if not variant.product.is_active:
        return Response({"error": "This product is no longer available."}, status=409)
    if quantity > variant.stock or quantity > 100:
        return Response({"error": f"Only {min(variant.stock, 100)} units can be added.", "available_stock": variant.stock}, status=409)
    return None

@method_decorator(never_cache, name="dispatch")
class CartView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(cart_payload(request.user))

@method_decorator(never_cache, name="dispatch")
class AddCartItemView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        serializer = AddItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lock_customer(request.user)
        variant = get_object_or_404(ProductVariant.objects.select_related("product"), pk=serializer.validated_data["variant_id"])
        item = CartItem.objects.filter(customer=request.user, variant=variant).first()
        quantity = (item.quantity if item else 0) + serializer.validated_data["quantity"]
        error = stock_error(variant, quantity)
        if error is not None:
            return error
        if item:
            item.quantity = quantity
            item.save(update_fields=["quantity", "updated_at"])
        else:
            CartItem.objects.create(customer=request.user, variant=variant, quantity=quantity)
        return Response(cart_payload(request.user), status=200 if item else 201)

@method_decorator(never_cache, name="dispatch")
class CartItemView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def patch(self, request, item_id):
        serializer = QuantitySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lock_customer(request.user)
        item = get_object_or_404(CartItem.objects.select_related("variant__product"), pk=item_id, customer=request.user)
        quantity = serializer.validated_data["quantity"]
        error = stock_error(item.variant, quantity)
        if error is not None:
            return error
        item.quantity = quantity
        item.save(update_fields=["quantity", "updated_at"])
        return Response(cart_payload(request.user))

    @transaction.atomic
    def delete(self, request, item_id):
        lock_customer(request.user)
        item = get_object_or_404(CartItem, pk=item_id, customer=request.user)
        item.delete()
        return Response(cart_payload(request.user))
