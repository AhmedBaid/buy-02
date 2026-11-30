package com.buy_02.order_service.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController 
@PreAuthorize("hasRole('CLIENT')")
@RequestMapping ("/address")
public class AddressController {
}
