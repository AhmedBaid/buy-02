package com.buy_02.order_service.client;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import com.buy_02.order_service.dto.response.ProductStockResponse;
import com.buy_02.order_service.exception.GlobalException;

import feign.FeignException;
import lombok.extern.slf4j.Slf4j;

/**
 * Talks to product-service to read the real stock of a product.
 */
@Component
@Slf4j
public class ProductClient {

    private final ProductApi api;

    public ProductClient(ProductApi api) {
        this.api = api;
    }

    /**
     * @return available quantity of the product
     * @throws GlobalException when the product does not exist or product-service is unreachable
     */
    public Long stock(String productId) {
        try {
            ProductStockResponse response = api.stock(productId);
            return response == null ? null : response.quantity();
        } catch (FeignException.NotFound e) {
            throw new GlobalException("product not found", HttpStatus.NOT_FOUND);
        } catch (FeignException e) {
            log.warn("Could not load stock of product {}: {}", productId, e.getMessage());
            throw new GlobalException("product service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }
}
