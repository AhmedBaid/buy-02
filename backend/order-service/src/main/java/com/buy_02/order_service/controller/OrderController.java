package com.buy_02.order_service.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.buy_02.order_service.dto.request.OrderRequestDto;
import com.buy_02.order_service.models.Order;
import com.buy_02.order_service.service.OrderService;

import jakarta.validation.Valid;

@RestController
@PreAuthorize("hasRole('CLIENT')")
@RequestMapping("/order")
public class OrderController {
    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping("/create")
    public List<Order> createOrder(@Valid @RequestBody OrderRequestDto orderRequestDto, Principal principal) {
        String userId = principal.getName();
        return orderService.createOrder(orderRequestDto, userId);
    }

    @GetMapping
    public List<Order> getOrders(Principal principal) {
        String userId = principal.getName();
        return orderService.getOrders(userId);
    }
}
