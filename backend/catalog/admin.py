from django.contrib import admin
from .models import Category, Product, ProductVariant

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "slug", "parent"]
    prepopulated_fields = {"slug": ("name",)}

class VariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 0

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["name", "category", "price", "is_active"]
    list_filter = ["category", "is_active"]
    prepopulated_fields = {"slug": ("name",)}
    search_fields = ["name"]
    inlines = [VariantInline]

@admin.register(ProductVariant)
class VariantAdmin(admin.ModelAdmin):
    list_display = ["sku", "product", "size", "color", "stock"]
    list_filter = ["size", "color"]
    search_fields = ["sku", "product__name"]
