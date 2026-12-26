from django.conf import settings
from django.db import models
from catalog.models import ProductVariant

class CartItem(models.Model):
    customer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="cart_items")
    variant = models.ForeignKey(ProductVariant, on_delete=models.CASCADE, related_name="cart_items")
    quantity = models.PositiveIntegerField(default=1)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["id"]
        constraints = [
            models.UniqueConstraint(fields=["customer", "variant"], name="cart_unique_customer_variant"),
            models.CheckConstraint(condition=models.Q(quantity__gte=1, quantity__lte=100), name="cart_quantity_between_1_and_100"),
        ]

    def __str__(self):
        return f"{self.customer_id}: {self.variant.sku} x {self.quantity}"
