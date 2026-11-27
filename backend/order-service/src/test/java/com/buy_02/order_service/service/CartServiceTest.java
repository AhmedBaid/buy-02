package com.buy_02.order_service.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import com.buy_02.order_service.client.ProductClient;
import com.buy_02.order_service.dto.request.AddCartItemRequest;
import com.buy_02.order_service.exception.GlobalException;
import com.buy_02.order_service.models.Cart;
import com.buy_02.order_service.models.CartItem;
import com.buy_02.order_service.repository.CartRepository;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

    @Mock
    private CartRepository cartRepository;

    @Mock
    private ProductClient productStockClient;

    @InjectMocks
    private CartService cartService;

    @Test
    void addCartItem_addsNewItemWhenStockIsAvailable() {
        when(cartRepository.findByUserId("user-1")).thenReturn(Optional.empty());
        when(productStockClient.stock("product-1")).thenReturn(10L);
        when(cartRepository.save(any(Cart.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var result = cartService.addCartItem(request(2L), "user-1");

        assertEquals("user-1", result.getUserId());
        assertEquals(1, result.getItems().size());
        assertEquals("product-1", result.getItems().getFirst().getProductId());
        assertEquals(2L, result.getItems().getFirst().getQuantity());
    }

    @Test
    void addCartItem_rejectsQuantityAboveStock() {
        when(cartRepository.findByUserId("user-1")).thenReturn(Optional.empty());
        when(productStockClient.stock("product-1")).thenReturn(1L);

        var ex = assertThrows(GlobalException.class, () -> cartService.addCartItem(request(2L), "user-1"));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        verify(cartRepository, never()).save(any(Cart.class));
    }

    @Test
    void addCartItem_incrementsExistingItemWhenStockIsAvailable() {
        var cart = cartWithItem(2L);
        when(cartRepository.findByUserId("user-1")).thenReturn(Optional.of(cart));
        when(productStockClient.stock("product-1")).thenReturn(3L);
        when(cartRepository.save(cart)).thenReturn(cart);

        var result = cartService.addCartItem(request(1L), "user-1");

        assertEquals(3L, result.getItems().getFirst().getQuantity());
    }

    @Test
    void updateCartItemUp_increasesQuantityWhenStockIsAvailable() {
        var cart = cartWithItem(2L);
        when(cartRepository.findByUserId("user-1")).thenReturn(Optional.of(cart));
        when(productStockClient.stock("product-1")).thenReturn(3L);
        when(cartRepository.save(cart)).thenReturn(cart);

        var result = cartService.updateCartItemUp("product-1", "user-1");

        assertEquals(3L, result.getItems().getFirst().getQuantity());
    }

    @Test
    void updateCartItemUp_rejectsWhenStockIsExhausted() {
        var cart = cartWithItem(2L);
        when(cartRepository.findByUserId("user-1")).thenReturn(Optional.of(cart));
        when(productStockClient.stock("product-1")).thenReturn(2L);

        var ex = assertThrows(GlobalException.class,
                () -> cartService.updateCartItemUp("product-1", "user-1"));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        verify(cartRepository, never()).save(any(Cart.class));
    }

    @Test
    void updateCartItemDown_decreasesQuantity() {
        var cart = cartWithItem(2L);
        when(cartRepository.findByUserId("user-1")).thenReturn(Optional.of(cart));
        when(productStockClient.stock("product-1")).thenReturn(5L);
        when(cartRepository.save(cart)).thenReturn(cart);

        var result = cartService.updateCartItemDown("product-1", "user-1");

        assertEquals(1L, result.getItems().getFirst().getQuantity());
    }

    @Test
    void updateCartItemDown_removesItemAtOne() {
        var cart = cartWithItem(1L);
        when(cartRepository.findByUserId("user-1")).thenReturn(Optional.of(cart));
        when(cartRepository.save(cart)).thenReturn(cart);

        var result = cartService.updateCartItemDown("product-1", "user-1");

        assertEquals(0, result.getItems().size());
    }

    private static AddCartItemRequest request(Long quantity) {
        var request = new AddCartItemRequest();
        request.setProductId("product-1");
        request.setName("Keyboard");
        request.setDescription("Mechanical keyboard");
        request.setPrice(99.99);
        request.setQuantity(quantity);
        return request;
    }

    private static Cart cartWithItem(Long quantity) {
        var cart = new Cart();
        cart.setUserId("user-1");
        cart.getItems().add(new CartItem("product-1", "Keyboard", "Mechanical keyboard", 99.99, quantity));
        return cart;
    }
}
