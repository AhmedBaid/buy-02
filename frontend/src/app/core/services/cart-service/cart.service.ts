import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../../const/variables';

export interface CartItemResponse {
  productId: string;
  quantity: number;
  name: string;
  description: string;
  price: number;
  imageUrls: string[];
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly http = inject(HttpClient);

  addItem(productId: string): Observable<void> {
    return this.http.post<void>(`${API_URL}/cart/add/item/${encodeURIComponent(productId)}`, {});
  }
}
