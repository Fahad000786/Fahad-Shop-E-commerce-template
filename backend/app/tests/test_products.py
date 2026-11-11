"""Product catalogue tests."""

import pytest


@pytest.mark.asyncio
async def test_list_products(client, seed_product):
    product, _ = seed_product
    resp = await client.get("/api/v1/products/")
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["total"] >= 1
    assert any(p["slug"] == "test-headphones" for p in data["items"])


@pytest.mark.asyncio
async def test_get_product_by_slug(client, seed_product):
    product, _ = seed_product
    resp = await client.get(f"/api/v1/products/{product.slug}")
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["slug"] == "test-headphones"
    assert data["id"] == str(product.id)
    assert len(data["variants"]) >= 1


@pytest.mark.asyncio
async def test_featured_products(client, seed_product):
    resp = await client.get("/api/v1/products/featured")
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert isinstance(data, list)


@pytest.mark.asyncio
async def test_search_products(client, seed_product):
    resp = await client.get("/api/v1/products/search?q=headphones")
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["total"] >= 1


@pytest.mark.asyncio
async def test_list_categories(client, seed_category):
    resp = await client.get("/api/v1/categories/")
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert any(c["slug"] == "tech" for c in data)


@pytest.mark.asyncio
async def test_get_category_by_slug(client, seed_category):
    resp = await client.get("/api/v1/categories/tech")
    assert resp.status_code == 200, resp.text
    assert resp.json()["slug"] == "tech"
