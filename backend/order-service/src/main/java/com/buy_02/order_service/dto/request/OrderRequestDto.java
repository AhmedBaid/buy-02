package com.buy_02.order_service.dto.request;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import lombok.Getter;

@Getter
public class OrderRequestDto {
    @NotBlank(message = "Address ID is required")
    private String addressId;

    @NotEmpty(message = "At least one product must be selected")
    private List<@NotBlank(message = "Product ID is required") String> productIds;
}
