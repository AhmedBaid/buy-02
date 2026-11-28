package com.buy_02.order_service.service;

import java.util.Objects;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.buy_02.order_service.client.ProductClient;
import com.buy_02.order_service.dto.request.AddCartItemRequest;
import com.buy_02.order_service.exception.GlobalException;
import com.buy_02.order_service.models.Cart;
import com.buy_02.order_service.models.CartItem;
import com.buy_02.order_service.repository.CartRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CartService {
    private final CartRepository cartRepository;
    private final ProductClient productClient;

    // add a new item to the cart or update the quantity if it already exists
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

        long newQuantity = existingItem != null
                ? existingItem.getQuantity() + 1
                : 1L;

        // Check the real stock from product-service before adding/updating quantity
        checkStock(request.getProductId(), newQuantity);

        if (existingItem != null) {
            existingItem.setQuantity(newQuantity);
        } else {
            CartItem newItem = new CartItem(
                    request.getProductId(),
                    request.getName(),
                    request.getDescription(),
                    request.getPrice(),
                    newQuantity);

            cart.getItems().add(newItem);
        }

        return cartRepository.save(cart);
    }

    // check stock availability for a product via product service
    // private void checkStock(String productId, Long requestedQuantity) {
    // Long availableStock = productClient.stock(productId);
    // if (availableStock == null) {
    // throw new GlobalException("product stock not available",
    // HttpStatus.BAD_REQUEST);
    // }
    // if (availableStock < requestedQuantity) {
    // throw new GlobalException(
    // "only " + availableStock + " items in stock, requested " + requestedQuantity,
    // HttpStatus.BAD_REQUEST);
    // }
    // }
    private void checkStock(String productId, long requestedQuantity) {
        Long availableStock = productClient.stock(productId);
        System.out.println("Available stock for product " + productId + ": " + availableStock);

        if (availableStock == null) {
            throw new GlobalException(
                    "Could not retrieve product stock or product does not exist",
                    HttpStatus.SERVICE_UNAVAILABLE);
        }

        if (requestedQuantity > availableStock) {
            throw new GlobalException(
                    "Not enough stock available",
                    HttpStatus.BAD_REQUEST);
        }
    }

    // get the items of my cart
    public Cart getMyCart(String userId) {
        Optional<Cart> optionalCart = cartRepository.findByUserId(userId);
        if (optionalCart.isPresent()) {
            return optionalCart.get();
        } else {
            Cart newCart = new Cart();
            newCart.setUserId(userId);
            return cartRepository.save(newCart);
        }
    }

    // increase the quantity of a specific item in the cart
    public Cart updateCartItemUp(String productId, String userId) {
        Cart cart = cartRepository.findByUserId(userId)
                .orElseThrow(() -> new GlobalException("cart not found", HttpStatus.BAD_REQUEST));

        CartItem existingItem = null;

        for (CartItem item : cart.getItems()) {
            if (Objects.equals(item.getProductId(), productId)) {
                existingItem = item;
                break;
            }
        }

        if (existingItem == null) {
            throw new GlobalException("item not found in cart", HttpStatus.BAD_REQUEST);
        }

        // Check stock before increasing quantity
        checkStock(productId, existingItem.getQuantity() + 1);

        existingItem.setQuantity(existingItem.getQuantity() + 1);
        return cartRepository.save(cart);
    }

    // decrease the quantity of a specific item in the cart
    public Cart updateCartItemDown(String productId, String userId) {
        Cart cart = cartRepository.findByUserId(userId)
                .orElseThrow(() -> new GlobalException("cart not found", HttpStatus.BAD_REQUEST));

        CartItem existingItem = null;

        for (CartItem item : cart.getItems()) {
            if (Objects.equals(item.getProductId(), productId)) {
                existingItem = item;
                break;
            }
        }

        if (existingItem == null) {
            throw new GlobalException("item not found in cart", HttpStatus.BAD_REQUEST);
        }

        if (existingItem.getQuantity() <= 1) {
            // Remove the item if quantity is 1 or less
            cart.getItems().remove(existingItem);
        } else {
            // Check stock before decreasing quantity
            checkStock(productId, existingItem.getQuantity() - 1);
            existingItem.setQuantity(existingItem.getQuantity() - 1);
        }

        return cartRepository.save(cart);
    }

    // delete a specific item from the cart
    public Cart removeCartItem(String productId, String userId) {
        Cart cart = cartRepository.findByUserId(userId)
                .orElseThrow(() -> new GlobalException("cart not found", HttpStatus.BAD_REQUEST));

        CartItem existingItem = null;

        for (CartItem item : cart.getItems()) {
            if (Objects.equals(item.getProductId(), productId)) {
                existingItem = item;
                break;
            }
        }

        if (existingItem != null) {
            cart.getItems().remove(existingItem);
        }

        return cartRepository.save(cart);
    }

    // clear the cart for a specific user
    public void clearCart(String userId) {
        Cart cart = cartRepository.findByUserId(userId)
                .orElseThrow(() -> new GlobalException("cart not found", HttpStatus.BAD_REQUEST));
        cart.getItems().clear();
        cartRepository.save(cart);
    }
}