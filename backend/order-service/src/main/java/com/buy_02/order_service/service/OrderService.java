package com.buy_02.order_service.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.buy_02.order_service.client.ProductClient;
import com.buy_02.order_service.dto.request.OrderRequestDto;
import com.buy_02.order_service.dto.response.ProductDetailsResponse;
import com.buy_02.order_service.exception.GlobalException;
import com.buy_02.order_service.models.Address;
import com.buy_02.order_service.models.Cart;
import com.buy_02.order_service.models.CartItem;
import com.buy_02.order_service.models.Order;
import com.buy_02.order_service.models.OrderItem;
import com.buy_02.order_service.repository.AddressRepository;
import com.buy_02.order_service.repository.OrderRepository;

@Service
public class OrderService {
    private final OrderRepository orderRepository;
    private final AddressRepository addressRepository;
    private final CartService cartService;
    private final ProductClient productClient;

    public OrderService(OrderRepository orderRepository, AddressRepository addressRepository, CartService cartService,
            ProductClient productClient) {
        this.orderRepository = orderRepository;
        this.addressRepository = addressRepository;
        this.cartService = cartService;
        this.productClient = productClient;
    }

    public List<Order> createOrder(OrderRequestDto orderRequestDto, String userId) {
        Address address = addressRepository.findById(orderRequestDto.getAddressId())
                .orElseThrow(() -> new GlobalException("Address not found", HttpStatus.NOT_FOUND));

        if (!address.getUserId().equals(userId)) {
            throw new GlobalException("Address does not belong to the user", HttpStatus.FORBIDDEN);
        }

        if (orderRequestDto.getProductIds() == null || orderRequestDto.getProductIds().isEmpty()) {
            throw new GlobalException("No products selected", HttpStatus.BAD_REQUEST);
        }

        Cart cart = cartService.getCart(userId);
        Set<String> selectedProductIds = new LinkedHashSet<>(orderRequestDto.getProductIds());
        Set<String> cartProductIds = cart.getItems().stream()
                .map(CartItem::getProductId)
                .collect(java.util.stream.Collectors.toSet());

        if (!cartProductIds.containsAll(selectedProductIds)) {
            throw new GlobalException(
                    "One or more products are not in your cart",
                    HttpStatus.BAD_REQUEST);
        }

        Map<String, List<OrderItem>> itemsBySeller = new LinkedHashMap<>();
        for (CartItem cartItem : cart.getItems()) {
            if (!selectedProductIds.contains(cartItem.getProductId())) {
                continue;
            }
            ProductDetailsResponse product = productClient.getProductDetails(cartItem.getProductId());
            if (product == null || product.getUserId() == null || product.getUserId().isBlank()) {
                throw new GlobalException("Could not retrieve the product seller", HttpStatus.SERVICE_UNAVAILABLE);
            }
            if (product.getPrice() == null || cartItem.getQuantity() == null || cartItem.getQuantity() <= 0) {
                throw new GlobalException("Product price or cart quantity is invalid", HttpStatus.BAD_REQUEST);
            }

            checkStock(cartItem.getProductId(), cartItem.getQuantity());

            String sellerId = product.getUserId();
            if (!itemsBySeller.containsKey(sellerId)) {
                itemsBySeller.put(sellerId, new ArrayList<>());
            }

            OrderItem orderItem = toOrderItem(cartItem, product);

            itemsBySeller.get(sellerId).add(orderItem);
        }

        String orderGroupId = UUID.randomUUID().toString();
        List<Order> orders = itemsBySeller.entrySet().stream()
                .map(entry -> buildOrder(userId, entry.getKey(), entry.getValue(), address, orderGroupId))
                .toList();

        List<Order> savedOrders = orderRepository.saveAll(orders);
        cartService.removeCartItems(userId, selectedProductIds);
        return savedOrders;
    }

    public List<Order> getOrders(String userId) {
        return orderRepository.findAllByUserId(userId);
    }

    private void checkStock(String productId, long requestedQuantity) {
        Long availableStock = productClient.stock(productId);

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

    private OrderItem toOrderItem(CartItem cartItem, ProductDetailsResponse product) {
        OrderItem item = new OrderItem();
        item.setProductId(cartItem.getProductId());
        item.setProductName(product.getName());
        item.setProductImage(product.getImageUrls());
        item.setQuantity(cartItem.getQuantity());
        item.setPrice(product.getPrice());
        return item;
    }

    private Order buildOrder(String userId, String sellerId, List<OrderItem> items, Address address,
            String orderGroupId) {
        Order order = new Order();
        order.setUserId(userId);
        order.setSellerId(sellerId);
        order.setOrderGroupId(orderGroupId);
        order.setItems(items);
        order.setTotalPrice(items.stream()
                .mapToDouble(item -> item.getPrice() * item.getQuantity())
                .sum());
        order.setShippingAddress(address);
        return order;
    }
}
