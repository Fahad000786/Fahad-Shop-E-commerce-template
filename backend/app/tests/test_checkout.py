"""Checkout / order creation tests."""

import pytest


@pytest.mark.asyncio
async def test_create_order_cod(client, auth_headers, seed_product, seed_user):
    headers, _, _ = auth_headers
    product, variant = seed_product

    # Add item to cart
    await client.post(
        "/api/v1/cart/items",
        json={"variant_id": str(variant.id), "quantity": 1},
        headers=headers,
    )

    resp = await client.post(
        "/api/v1/checkout/",
        json={
            "items": [{"variant_id": str(variant.id), "quantity": 1}],
            "shipping_address": {
                "recipient_name": "Buyer One",
                "phone": "+92 300 1234567",
                "line1": "House 1",
                "city": "Lahore",
                "province": "Punjab",
                "postal_code": "54000",
                "country": "PK",
            },
            "shipping_method": "standard",
            "payment_method": "cod",
        },
        headers=headers,
    )
    assert resp.status_code == 201, resp.text
    order = resp.json()
    assert order["number"].startswith("FS-")
    assert order["status"] == "pending"
    assert order["payment_status"] == "pending"
    assert order["grand_total_minor_units"] == product.base_price_minor_units
    assert order["id"] is not None


@pytest.mark.asyncio
async def test_create_order_idempotency(client, auth_headers, seed_product):
    headers, _, _ = auth_headers
    product, variant = seed_product
    key = "idempotency-test-key-001"

    payload = {
        "items": [{"variant_id": str(variant.id), "quantity": 1}],
        "shipping_address": {
            "recipient_name": "Buyer One",
            "phone": "+92 300 1234567",
            "line1": "House 1",
            "city": "Lahore",
            "province": "Punjab",
            "postal_code": "54000",
            "country": "PK",
        },
        "payment_method": "cod",
        "idempotency_key": key,
    }

    r1 = await client.post("/api/v1/checkout/", json=payload, headers=headers)
    assert r1.status_code == 201, r1.text
    order_number = r1.json()["number"]

    r2 = await client.post("/api/v1/checkout/", json=payload, headers=headers)
    assert r2.status_code == 201, r2.text
    assert r2.json()["number"] == order_number  # same order returned


@pytest.mark.asyncio
async def test_coupon_validation(client, db_session, seed_user):
    from app.models.coupon import Coupon
    from app.core.config import settings

    coupon = Coupon(
        code="FAHAD10",
        type="percentage",
        value_minor_units=10,
        min_order_amount_minor_units=500_000,
        max_discount_minor_units=250_000,
        is_active=True,
    )
    db_session.add(coupon)
    await db_session.commit()

    resp = await client.post(
        "/api/v1/coupons/validate",
        json={"code": "FAHAD10"},
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["code"] == "FAHAD10"
    # subtotal default 0 -> discount 0
    assert data["discount_minor_units"] == 0
