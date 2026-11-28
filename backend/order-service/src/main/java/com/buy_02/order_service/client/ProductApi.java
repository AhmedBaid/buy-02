package com.buy_02.order_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.buy_02.order_service.dto.response.ProductDetailsResponse;
import com.buy_02.order_service.dto.response.ProductStockResponse;

// Feign client to communicate with the product-service to get the stock of a product
@FeignClient(name = "product-service", path = "/products")
public interface ProductApi {

    @GetMapping("/{id}/stock")
    ProductStockResponse stock(@PathVariable("id") String id);

    @GetMapping("/{id}")
    ProductDetailsResponse getProductDetails(@PathVariable("id") String id);
}
