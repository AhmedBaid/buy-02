package com.buy_02.order_service.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import com.buy_02.order_service.client.ProductClient;
import com.buy_02.order_service.dto.request.OrderRequestDto;
import com.buy_02.order_service.dto.response.ProductDetailsResponse;
import com.buy_02.order_service.models.Address;
import com.buy_02.order_service.models.Cart;
import com.buy_02.order_service.models.CartItem;
import com.buy_02.order_service.models.Order;
import com.buy_02.order_service.repository.AddressRepository;
import com.buy_02.order_service.repository.OrderRepository;

class OrderServiceTest {
    private final OrderRepository orderRepository = mock(OrderRepository.class);
    private final AddressRepository addressRepository = mock(AddressRepository.class);
    private final CartService cartService = mock(CartService.class);
    private final ProductClient productClient = mock(ProductClient.class);
    private final OrderService orderService = new OrderService(
            orderRepository, addressRepository, cartService, productClient);

    @Test
    void createOrderStoresProductCategoryOnOrderItem() {
        OrderRequestDto request = new OrderRequestDto();
        ReflectionTestUtils.setField(request, "addressId", "address-1");
        ReflectionTestUtils.setField(request, "productIds", List.of("product-1"));

        Address address = new Address();
        address.setUserId("client-1");
        when(addressRepository.findById("address-1")).thenReturn(Optional.of(address));

        CartItem cartItem = new CartItem("product-1", 2L);
        Cart cart = new Cart();
        cart.setItems(List.of(cartItem));
        when(cartService.getCart("client-1")).thenReturn(cart);

        ProductDetailsResponse product = new ProductDetailsResponse();
        product.setUserId("seller-1");
        product.setName("Keyboard");
        product.setCategory("Electronics");
        product.setPrice(10.0);
        when(productClient.getProductDetails("product-1")).thenReturn(product);
        when(orderRepository.saveAll(anyList())).thenAnswer(invocation -> invocation.getArgument(0));

        List<Order> savedOrders = orderService.createOrder(request, "client-1");

        assertEquals("Electronics", savedOrders.getFirst().getItems().getFirst().getCategory());
    }
}
