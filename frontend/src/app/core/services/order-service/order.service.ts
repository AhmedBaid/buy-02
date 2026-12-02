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
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);

  createOrder(request: CreateOrderRequest): Observable<Order[]> {
    return this.http.post<Order[]>(`${API_URL}/order/create`, request);
  }
}
