package com.buy_02.order_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.buy_02.order_service.dto.response.ProductStockResponse;

/**
 * Feign contract for the product-service stock endpoint.
 */
@FeignClient(name = "product-service", path = "/products")
public interface ProductApi {

    @GetMapping("/{id}/stock")
    ProductStockResponse stock(@PathVariable("id") String id);
}
