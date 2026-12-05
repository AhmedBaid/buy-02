package com.buy_02.order_service.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.buy_02.order_service.dto.response.ClientAnalytics;
import com.buy_02.order_service.dto.response.SellerAnalytics;
import com.buy_02.order_service.enums.OrderStatus;
import com.buy_02.order_service.models.Order;
import com.buy_02.order_service.models.OrderItem;
import com.buy_02.order_service.repository.OrderRepository;

class AnalyticsServiceTest {
    private final OrderRepository orderRepository = mock(OrderRepository.class);
    private final AnalyticsService analyticsService = new AnalyticsService(orderRepository);

    @Test
    void sellerAnalyticsExcludesCancelledOrdersFromRevenueAndProductTotals() {
        Order pendingOrder = order(OrderStatus.PENDING, 15.0, item("product-1", 2, 5.0));
        Order deliveredOrder = order(OrderStatus.DELIVERED, 14.0, item("product-2", 1, 14.0));
        Order cancelledOrder = order(OrderStatus.CANCELLED, 30.0, item("product-1", 3, 10.0));
        when(orderRepository.findAllBySellerId("seller"))
                .thenReturn(List.of(pendingOrder, deliveredOrder, cancelledOrder));

        SellerAnalytics analytics = analyticsService.getSellerAnalytics("seller");

        assertEquals(29.0, analytics.getTotalRevenue().doubleValue());
        assertEquals(3, analytics.getTotalOrders());
        assertEquals(3, analytics.getTotalProductsSold());
        assertEquals(1, analytics.getTotalCancelledOrders());
        assertEquals(100.0 / 3.0, analytics.getCancellationRate());
        assertEquals("product-1", analytics.getTopFiveSellingProducts().get(0).getProductId());
        assertEquals(List.of(), analytics.getTopFiveSellingCategories());
    }

    @Test
    void clientAnalyticsCountsSellerOrdersAsOneCheckoutAndExcludesCancelledSpend() {
        Order firstSellerOrder = order(OrderStatus.DELIVERED, 12.0, item("product-1", 2, 6.0));
        firstSellerOrder.setOrderGroupId("checkout-1");
        Order secondSellerOrder = order(OrderStatus.CANCELLED, 8.0, item("product-2", 1, 8.0));
        secondSellerOrder.setOrderGroupId("checkout-1");
        when(orderRepository.findAllByUserId("client"))
                .thenReturn(List.of(firstSellerOrder, secondSellerOrder));

        ClientAnalytics analytics = analyticsService.getClientAnalytics("client");

        assertEquals(12, analytics.getTotalSpent());
        assertEquals(1, analytics.getTotalOrders());
        assertEquals(2, analytics.getTotalProductsPurchased());
        assertEquals("product-1", analytics.getTopFivePurchasedProducts().get(0).getProductId());
        assertEquals(List.of(), analytics.getTopFiveFavoriteCategories());
    }

    private Order order(OrderStatus status, double totalPrice, OrderItem item) {
        Order order = new Order();
        order.setStatus(status);
        order.setTotalPrice(totalPrice);
        order.setItems(List.of(item));
        return order;
    }

    private OrderItem item(String productId, long quantity, double price) {
        OrderItem item = new OrderItem();
        item.setProductId(productId);
        item.setProductName(productId);
        item.setQuantity(quantity);
        item.setPrice(price);
        return item;
    }
}
