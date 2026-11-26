package com.buy_02.order_service.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AddCartItemRequest {
    @NotBlank
    private String productId;
    @NotBlank
    private String name;
    private String description;
    @NotNull
    @Positive
    private Double price;
    @NotNull
    @Positive
    private Long quantity;
}
