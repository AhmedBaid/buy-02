package com.buy_02.order_service.models;

import lombok.Getter;

@Getter
public class CartItem {
    private String productId;
    private String name;
    private String description;
    private Double price;
    private Long quantity;
}