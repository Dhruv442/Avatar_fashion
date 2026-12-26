# AVATAR — Milestone 1: catalog

## System
React (future) → HTTP/JSON REST API → Django models/ORM → PostgreSQL (target).
Start with a modular monolith. Accounts, cart and orders will be separate Django apps later.

## ER model
Category 1 — many Product; a parent category can have subcategories.
Product 1 — many ProductVariant.
Each product variant is a sellable SKU with independently tracked size, color, stock.

A black T-shirt in M and L can be the same product with two variants.
The M variant can have 5 units while the L variant has 0. Products
have an exact decimal price in INR; stock cannot be negative, and
a product/size/color combination and SKU must be unique.

## Code walkthrough
- models.py: database schema and constraints
- serializers.py: converts model data to JSON
- views.py: queries active products and gives read-only HTTP responses
- urls.py: maps /api/products/ and /api/products/<id>/
- admin.py: Django admin is the initial catalog management UI.
- test_catalog.py: verifies stock, hidden products, constraints and read-only API.

## Practice
Change seed data to add a new blue T-shirt variant without changing existing
sample rows. Run the API and explain how the backend tells the UI that L is
out of stock while M is available.

## Scope
No React storefront, authentication for customers, cart, checkout or payment
integration yet. PostgreSQL is the target; SQLite can run local smoke tests,
not concurrency/transaction acceptance tests. Payment will be sandbox-only.
