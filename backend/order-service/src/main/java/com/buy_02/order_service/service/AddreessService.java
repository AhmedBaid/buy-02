package com.buy_02.order_service.service;

import org.springframework.stereotype.Service;

import com.buy_02.order_service.dto.request.AddCartItemRequest;
import com.buy_02.order_service.models.Cart;
import com.buy_02.order_service.repository.CartRepository;

@Service
public class AddreessService {
    private final CartRepository cartRepository;

    public AddreessService(CartRepository cartRepository) {
        this.cartRepository = cartRepository;
    }

    public Cart addCartItem(AddCartItemRequest request, String userId) {

        return null;
    }
}