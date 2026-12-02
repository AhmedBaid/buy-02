package com.buy_02.order_service.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.buy_02.order_service.models.Order;
import com.buy_02.order_service.service.OrderService;

@RestController
@PreAuthorize("hasRole('SELLER')")
@RequestMapping("/order")
public class OrderControllerSeller {
    private final OrderService orderService;

    public OrderControllerSeller(OrderService orderService) {
        this.orderService = orderService;
    }

    // get orders for a seller
    @GetMapping("/seller")
    public List<Order> getSellerOrders(Principal principal) {
        String userId = principal.getName();
        return orderService.getSellerOrders(userId);
    }
}
