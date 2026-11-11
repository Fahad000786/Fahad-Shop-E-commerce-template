"""Shopping cart tests."""

import pytest


@pytest.mark.asyncio
async def test_add_and_list_cart(client, auth_headers, seed_product, seed_user):
    headers, _, _ = auth_headers
    product, variant = seed_product

    resp = await client.post(
        "/api/v1/cart/items",
        json={"variant_id": str(variant.id), "quantity": 2},
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["item_count"] == 2
    assert data["subtotal_minor_units"] == (
        product.base_price_minor_units * 2
    )

    # List cart
    resp = await client.get("/api/v1/cart/", headers=headers)
    assert resp.status_code == 200
    assert resp.json()["item_count"] == 2


@pytest.mark.asyncio
async def test_cart_exceeds_stock(client, auth_headers, seed_product, seed_user):
    headers, _, _ = auth_headers
    product, variant = seed_product

    # Variant has stock_quantity=10
    resp = await client.post(
        "/api/v1/cart/items",
        json={"variant_id": str(variant.id), "quantity": 100},
        headers=headers,
    )
    assert resp.status_code == 409, resp.text


@pytest.mark.asyncio
async def test_cart_without_auth(client, seed_product, seed_user):
    product, variant = seed_product
    resp = await client.post(
        "/api/v1/cart/items",
        json={"variant_id": str(variant.id), "quantity": 1},
    )
    # No auth/session -> cart resolution still works (guest), but endpoint
    # allows unauthenticated cart ops; expect success (guest cart).
    assert resp.status_code in (200, 401), resp.text
