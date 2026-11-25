package com.buy_02.order_service.models;

import java.util.List;

import lombok.Getter;

@Getter
public class OrderItem {
    private String productId;
    private String productName;
    private List<String> productImage;
    private Long quantity;
    private Double price;
}