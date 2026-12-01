package com.buy_02.order_service.dto.request;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;

@Getter
public class OrderRequestDto {
    @NotBlank(message = "Address ID is required")
    String addressId;
    List<String> productIds;
}