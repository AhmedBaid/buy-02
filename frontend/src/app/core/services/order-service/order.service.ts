import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../../const/variables';

export interface CreateOrderRequest {
  addressId: string;
  productIds: string[];
}

export interface Order {
  id: string;
  orderGroupId: string;
  totalPrice: number;
  status: string;
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  createdAt?: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  productImage: string[];
  quantity: number;
  price: number;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  postalCode: number;
  country: string;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);

  createOrder(request: CreateOrderRequest): Observable<Order[]> {
    return this.http.post<Order[]>(`${API_URL}/order/create`, request);
  }

  getClientOrders(): Observable<Order[][]> {
    return this.http.get<Order[][]>(`${API_URL}/order/client`);
  }

  getClientOrder(orderId: string): Observable<Order> {
    return this.http.get<Order>(`${API_URL}/order/client/${(orderId)}`);
  }

  getSellerOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(`${API_URL}/order/seller`);
  }

  getSellerOrder(orderId: string): Observable<Order> {
    return this.http.get<Order>(`${API_URL}/order/seller/${orderId}`);
  }

  advanceSellerOrderStatus(orderId: string): Observable<void> {
    return this.http.post<void>(`${API_URL}/order/seller/${orderId}/status`, null);
  }

  cancelClientOrder(groupId: string): Observable<void> {
    return this.http.post<void>(`${API_URL}/order/client/${groupId}/cancel`, null);
  }
}
