package com.buy_02.order_service.dto.request;

import lombok.Getter;

@Getter
public class AddCartItemRequest {
    private String productId;
    private String name;
    private String description;
    private Double price;
    private Long quantity;
}