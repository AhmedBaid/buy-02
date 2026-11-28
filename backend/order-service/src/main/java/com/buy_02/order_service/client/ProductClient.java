package com.buy_02.order_service.client;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import com.buy_02.order_service.dto.response.ProductStockResponse;
import com.buy_02.order_service.exception.GlobalException;

import feign.FeignException;
import lombok.extern.slf4j.Slf4j;


@Component
@Slf4j
public class ProductClient {

    private final ProductApi api;

    public ProductClient(ProductApi api) {
        this.api = api;
    }

    // Get the stock of a product from the product-service
    public Long stock(String productId) {
        try {
            ProductStockResponse response = api.stock(productId);
            return response == null ? null : response.getQuantity();
        } catch (FeignException.NotFound e) {
            throw new GlobalException("product not found", HttpStatus.NOT_FOUND);
        } catch (FeignException e) {
            log.warn("Could not load stock of product {}: {}", productId, e.getMessage());
            throw new GlobalException("product service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }
}
