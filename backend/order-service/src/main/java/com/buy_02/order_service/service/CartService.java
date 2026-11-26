package com.buy_02.order_service.service;

import java.util.Objects;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.buy_02.order_service.dto.request.AddCartItemRequest;
import com.buy_02.order_service.models.Cart;
import com.buy_02.order_service.models.CartItem;
import com.buy_02.order_service.repository.CartRepository;

@Service
public class CartService {
    private final CartRepository cartRepository;

    public CartService(CartRepository cartRepository) {
        this.cartRepository = cartRepository;
    }

    public Cart addCartItem(AddCartItemRequest request, String userId) {
        Optional<Cart> optionalCart = cartRepository.findByUserId(userId);

        Cart cart;

        if (optionalCart.isPresent()) {
            cart = optionalCart.get();
        } else {
            cart = new Cart();
            cart.setUserId(userId);
        }

        CartItem existingItem = null;

        for (CartItem item : cart.getItems()) {
            if (Objects.equals(item.getProductId(), request.getProductId())) {
                existingItem = item;
                break;
            }
        }

        if (existingItem != null) {
            existingItem.setQuantity(
                    existingItem.getQuantity() + request.getQuantity());
        } else {
            CartItem newItem = new CartItem(
                    request.getProductId(),
                    request.getName(),
                    request.getDescription(),
                    request.getPrice(),
                    request.getQuantity());

            cart.getItems().add(newItem);
        }

        return cartRepository.save(cart);
    }

    public Cart getCartByUserId(String userId) {
        Optional<Cart> optionalCart = cartRepository.findByUserId(userId);
        if (optionalCart.isPresent()) {
            return optionalCart.get();
        } else {
            Cart newCart = new Cart();
            newCart.setUserId(userId);
            return cartRepository.save(newCart);
        }
    }
}
