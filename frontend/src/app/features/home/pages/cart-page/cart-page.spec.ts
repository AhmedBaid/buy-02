import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { CartService } from '../../../../core/services/cart-service/cart.service';
import { OrderService } from '../../../../core/services/order-service/order.service';
import { ToastService } from '../../../../core/services/toast-service/toast.service';
import { CartPage } from './cart-page';

describe('CartPage', () => {
  let component: CartPage;
  let fixture: ComponentFixture<CartPage>;
  let cartService: { getMyCart: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    cartService = {
      getMyCart: vi.fn().mockReturnValue(of([])),
    };

    await TestBed.configureTestingModule({
      imports: [CartPage],
      providers: [
        { provide: CartService, useValue: cartService },
        { provide: OrderService, useValue: { createOrder: vi.fn() } },
        { provide: ToastService, useValue: { show: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CartPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('creates and loads the cart', () => {
    expect(component).toBeTruthy();
    expect(cartService.getMyCart).toHaveBeenCalled();
    expect(component.items()).toEqual([]);
  });
});
