from rest_framework import permissions, viewsets
from .models import Category, Product
from .serializers import CategorySerializer, ProductSerializer

class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.order_by("id")
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]

class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    # Fetch category and variants efficiently rather than making a query for every row.
    queryset = Product.objects.filter(is_active=True).select_related("category").prefetch_related("variants")
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]
