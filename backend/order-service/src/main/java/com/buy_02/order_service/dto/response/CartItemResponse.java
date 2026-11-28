package com.buy_02.order_service.dto.response;

import java.util.List;

public record CartItemResponse(
        String productId,
        Long quantity,
        String name,
        String description,
        Double price,
        List<String> imageUrls) {
}
