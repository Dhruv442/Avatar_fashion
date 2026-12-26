from django.contrib import admin
from .models import CartItem

@admin.register(CartItem)
class CartItemAdmin(admin.ModelAdmin):
    list_display = ["customer", "variant", "quantity", "updated_at"]
    search_fields = ["customer__username", "variant__sku"]
    list_filter = ["updated_at"]
