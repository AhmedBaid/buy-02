package com.buy_02.order_service.dto.response;

/**
 * Stock returned by product-service for a single product.
 */
public record ProductStockResponse(String id, Long quantity) {
}
