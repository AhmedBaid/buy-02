import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, ParamMap, Router } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { OrderProgressStepperComponent } from '../components/order-progress-stepper/order-progress-stepper';
import { OrderService } from '../../../core/services/order-service/order.service';
import type { Order } from '../../../core/services/order-service/order.service';
import { ToastService } from '../../../core/services/toast-service/toast.service';
import { OrderManagementPage } from './manage-seller-order-page/manage-seller-order-page';
import { OrderTrackingPage } from './track-client-order-page/track-client-order-page';

describe('Order detail pages', () => {
  let routeParams: BehaviorSubject<ParamMap>;
  let orderService: {
    getClientOrder: ReturnType<typeof vi.fn>;
    getSellerOrder: ReturnType<typeof vi.fn>;
    advanceSellerOrderStatus: ReturnType<typeof vi.fn>;
  };
  let toastService: { show: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };

  const createOrder = (status = 'PROCESSING'): Order => ({
    id: 'order-1',
    orderGroupId: 'checkout-1',
    totalPrice: 12,
    status,
    items: [
      {
        productId: 'product-1',
        productName: 'Product',
        productImage: ['/media/images/product-1'],
        quantity: 2,
        price: 6,
      },
    ],
    shippingAddress: {
      fullName: 'Customer',
      phone: '123456789',
      street: '1 Main Street',
      city: 'Town',
      postalCode: 12345,
      country: 'Country',
    },
  });

  beforeEach(() => {
    routeParams = new BehaviorSubject(convertToParamMap({ orderId: 'order-1' }));
    orderService = {
      getClientOrder: vi.fn().mockReturnValue(of(createOrder())),
      getSellerOrder: vi.fn().mockReturnValue(of(createOrder('PENDING'))),
      advanceSellerOrderStatus: vi.fn().mockReturnValue(of(undefined)),
    };
    toastService = { show: vi.fn() };
    router = { navigate: vi.fn() };

    TestBed.configureTestingModule({
      imports: [OrderTrackingPage, OrderManagementPage],
      providers: [
        { provide: ActivatedRoute, useValue: { paramMap: routeParams.asObservable() } },
        { provide: Router, useValue: router },
        { provide: OrderService, useValue: orderService },
        { provide: ToastService, useValue: toastService },
      ],
    });
  });

  it('loads client order details and renders the shared product/address panel', () => {
    const fixture = TestBed.createComponent(OrderTrackingPage);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    expect(orderService.getClientOrder).toHaveBeenCalledWith('order-1');
    expect(component.order()?.status).toBe('PROCESSING');
    expect(component.itemCount(component.order()!)).toBe(2);
    expect(component.productImage(component.order()!.items[0])).toContain('/media/images/product-1');
    const stepper = fixture.debugElement.query(
      (element) => element.componentInstance instanceof OrderProgressStepperComponent,
    ).componentInstance as OrderProgressStepperComponent;
    expect(stepper.isComplete(component.stages[0])).toBe(true);

    const summary = fixture.nativeElement.querySelector('app-order-details-summary') as HTMLElement;
    expect(summary.textContent).toContain('Delivery address');
    expect(summary.textContent).toContain('Customer');
    expect(summary.textContent).toContain('Product');
  });

  it('loads seller details and advances the current order status', () => {
    const fixture = TestBed.createComponent(OrderManagementPage);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    const order = component.order()!;
    expect(orderService.getSellerOrder).toHaveBeenCalledWith('order-1');
    expect(component.nextActionLabel(order.status)).toBe('Confirm order');
    component.advanceStatus(order);

    expect(orderService.advanceSellerOrderStatus).toHaveBeenCalledWith('order-1');
    expect(component.order()?.status).toBe('CONFIRMED');
    expect(toastService.show).toHaveBeenCalledWith('Order confirmed successfully.', 'success');

    const summary = fixture.nativeElement.querySelector('app-order-details-summary') as HTMLElement;
    expect(summary.textContent).toContain('Customer delivery address');
  });

  it('clears loading state and returns to the order list when the route has no ID', () => {
    routeParams.next(convertToParamMap({}));
    const fixture = TestBed.createComponent(OrderTrackingPage);
    fixture.detectChanges();

    expect(fixture.componentInstance.order()).toBeNull();
    expect(fixture.componentInstance.isLoading()).toBe(false);
    expect(orderService.getClientOrder).not.toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/order-tracking']);
    expect(toastService.show).toHaveBeenCalledWith('Invalid order ID. Please try again.', 'error');
  });

  it('reports load errors and navigates to the matching order list', () => {
    orderService.getSellerOrder.mockReturnValue(
      throwError(() => ({ error: { message: 'Order is unavailable.' } })),
    );
    const fixture = TestBed.createComponent(OrderManagementPage);
    fixture.detectChanges();

    expect(fixture.componentInstance.order()).toBeNull();
    expect(fixture.componentInstance.isLoading()).toBe(false);
    expect(toastService.show).toHaveBeenCalledWith('Order is unavailable.', 'error');
    expect(router.navigate).toHaveBeenCalledWith(['/order-management']);
  });
});
