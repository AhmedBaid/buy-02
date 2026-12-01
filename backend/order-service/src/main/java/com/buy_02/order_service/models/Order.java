package com.buy_02.order_service.models;

import java.time.Instant;
import java.util.List;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import com.buy_02.order_service.enums.OrderStatus;

import lombok.Getter;

@Document(collection = "order")
@Getter
public class Order {
    @Id
    private String id;

    private String userId;

    private String sellerId;

    private List<OrderItem> items;

    private Double totalPrice;

    private OrderStatus status = OrderStatus.PENDING;

    private Address shippingAddress;

    @CreatedDate
    private Instant createdAt;
    @LastModifiedDate
    private Instant updatedAt;
}