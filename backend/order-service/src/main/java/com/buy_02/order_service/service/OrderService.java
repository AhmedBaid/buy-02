package com.buy_02.order_service.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.buy_02.order_service.dto.request.OrderRequestDto;
import com.buy_02.order_service.exception.GlobalException;
import com.buy_02.order_service.models.Address;
import com.buy_02.order_service.models.Cart;
import com.buy_02.order_service.models.Order;
import com.buy_02.order_service.repository.AddressRepository;
import com.buy_02.order_service.repository.CartRepository;
import com.buy_02.order_service.repository.OrderRepository;

@Service
public class OrderService {
    private final OrderRepository orderRepository;
    private final AddressRepository addressRepository;
    private final CartRepository cartRepository;
    private final CartService cartService;

    public OrderService(OrderRepository orderRepository, AddressRepository addressRepository,
            CartRepository cartRepository, CartService cartService) {
        this.orderRepository = orderRepository;
        this.addressRepository = addressRepository;
        this.cartRepository = cartRepository;
        this.cartService = cartService;
    }

    public Order createOrder(OrderRequestDto orderRequestDto, String userId) {
        Address address = addressRepository.findById(orderRequestDto.getAddressId())
                .orElseThrow(() -> new GlobalException("Address not found", HttpStatus.NOT_FOUND));

        if (!address.getUserId().equals(userId)) {
            throw new GlobalException("Address does not belong to the user", HttpStatus.FORBIDDEN);
        }

        Cart cart = cartService.getCart(userId);
        

        return null;
    }

    public List<Order> getOrders(String userId) {
        return orderRepository.findAllByUserId(userId);
    }
}