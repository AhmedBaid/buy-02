package com.buy_02.order_service.client;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import com.buy_02.order_service.dto.response.ProductStockResponse;
import com.buy_02.order_service.exception.GlobalException;

import feign.FeignException;
import feign.Request;
import feign.Response;

@ExtendWith(MockitoExtension.class)
class ProductClientTest {

    @Mock
    private ProductApi api;

    @InjectMocks
    private ProductClient client;

    @Test
    void stock_returnsQuantityFromProductService() {
        when(api.stock("product-1")).thenReturn(new ProductStockResponse("product-1", 7L));

        assertEquals(7L, client.stock("product-1"));
    }

    @Test
    void stock_returnsNullWhenProductServiceReturnsNoBody() {
        when(api.stock("product-1")).thenReturn(null);

        assertNull(client.stock("product-1"));
    }

    @Test
    void stock_mapsMissingProductToNotFound() {
        when(api.stock("product-1")).thenThrow(errorStatus(404));

        var ex = assertThrows(GlobalException.class, () -> client.stock("product-1"));

        assertEquals(HttpStatus.NOT_FOUND, ex.getStatus());
    }

    @Test
    void stock_mapsProductServiceFailureToServiceUnavailable() {
        when(api.stock("product-1")).thenThrow(errorStatus(503));

        var ex = assertThrows(GlobalException.class, () -> client.stock("product-1"));

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getStatus());
    }

    private static FeignException errorStatus(int status) {
        var request = Request.create(Request.HttpMethod.GET, "/products/product-1/stock",
                Map.of(), (byte[]) null, null, null);
        return FeignException.errorStatus("ProductApi#stock", Response.builder()
                .status(status)
                .reason("error")
                .request(request)
                .build());
    }
}
