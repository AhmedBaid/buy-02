import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../../const/variables';

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  postalCode: number;
  country: string;
  createdAt?: string;
  updatedAt?: string;
}

@Injectable({ providedIn: 'root' })
export class AddressService {
  private readonly http = inject(HttpClient);

  getMyAddresses(): Observable<Address[]> {
    return this.http.get<Address[]>(`${API_URL}/address`);
  }
}
