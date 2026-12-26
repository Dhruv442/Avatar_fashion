from decimal import Decimal
from django.core.management.base import BaseCommand
from django.db import transaction
from catalog.models import Category, Product, ProductVariant

class Command(BaseCommand):
    help = "Create reproducible sample fashion catalog data (does not overwrite existing records)."

    @transaction.atomic
    def handle(self, *args, **options):
        samples = [
            ("Men", "men", "Everyday Black Tee", "everyday-black-tee", "799.00", [
                ("AV-M-BLK-M", "M", "Black", 5), ("AV-M-BLK-L", "L", "Black", 0),
            ]),
            ("Women", "women", "Linen Relaxed Shirt", "linen-relaxed-shirt", "1299.00", [
                ("AV-W-WHT-S", "S", "White", 8), ("AV-W-WHT-M", "M", "White", 3),
            ]),
            ("Kids", "kids", "Playday Cotton Tee", "playday-cotton-tee", "499.00", [
                ("AV-K-BLU-6", "6Y", "Blue", 4), ("AV-K-BLU-8", "8Y", "Blue", 6),
            ]),
        ]
        for name, slug, product_name, product_slug, price, variants in samples:
            category, _ = Category.objects.get_or_create(slug=slug, defaults={"name": name})
            product, _ = Product.objects.get_or_create(
                slug=product_slug, defaults={
                    "category": category, "name": product_name, "price": Decimal(price),
                    "description": "Synthetic catalog item for AVATAR learning demo.",
                }
            )
            for sku, size, color, stock in variants:
                ProductVariant.objects.get_or_create(
                    sku=sku, defaults={"product": product, "size": size, "color": color, "stock": stock}
                )
        self.stdout.write(self.style.SUCCESS("Sample catalog ready."))
