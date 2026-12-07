import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '../../const/variables';
import { OrderService } from './order.service';

describe('OrderService', () => {
  let service: OrderService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(OrderService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('fetches client analytics from the analytics endpoint', () => {
    service.getClientAnalytics().subscribe();

    const request = httpTesting.expectOne(`${API_URL}/analytics/client`);
    expect(request.request.method).toBe('GET');
    request.flush({ totalSpent: 0, topFiveFavoriteCategories: [] });
  });
});
