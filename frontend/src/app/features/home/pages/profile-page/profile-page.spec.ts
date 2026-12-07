import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ActivatedRoute } from '@angular/router';
import { ProfilePage } from './profile-page';
import { UserService } from '../../../../core/services/user-service/user.service';
import { MediaService } from '../../../../core/services/media-service/media.service';
import { ToastService } from '../../../../core/services/toast-service/toast.service';
import { AddressService } from '../../../../core/services/adresse-service/address.service';
import { CartService } from '../../../../core/services/cart-service/cart.service';
import { OrderService } from '../../../../core/services/order-service/order.service';

describe('ProfilePage', () => {
  let component: ProfilePage;
  let fixture: ComponentFixture<ProfilePage>;
  let userService: any;
  let mediaService: any;
  let toast: { show: ReturnType<typeof vi.fn> };
  let addressService: any;
  let cartService: any;
  let orderService: any;

  beforeEach(async () => {
    userService = {
      currentUser: signal<any>({ avatar: 'avatar.jpg' }),
    };
    mediaService = {
      mediaItems: signal<any[]>([]),
      serveMediaLocaly: vi.fn().mockReturnValue('blob-preview'),
      removeFiles: vi.fn(),
      UploadMedia: vi.fn().mockReturnValue(of({ MediaId: 'new-avatar.jpg' })),
    };
    toast = { show: vi.fn() };
    addressService = {
      getMyAddresses: vi.fn().mockReturnValue(of([])),
      addAddress: vi.fn().mockReturnValue(of({ id: 'address-1' })),
    };
    cartService = {
      getMyCart: vi.fn().mockReturnValue(of([])),
      addItem: vi.fn().mockReturnValue(of(undefined)),
      increaseItem: vi.fn().mockReturnValue(of(undefined)),
      decreaseItem: vi.fn().mockReturnValue(of(undefined)),
    };
    orderService = {
      createOrder: vi.fn().mockReturnValue(of([])),
      cancelClientOrder: vi.fn().mockReturnValue(of(undefined)),
      getSellerOrders: vi.fn().mockReturnValue(of([])),
      getSellerAnalytics: vi.fn().mockReturnValue(
        of({
          totalRevenue: 0,
          totalOrders: 0,
          totalProductsSold: 0,
          totalPendingOrders: 0,
          totalConfirmedOrders: 0,
          totalProcessingOrders: 0,
          totalDeliveredOrders: 0,
          totalCancelledOrders: 0,
          cancellationRate: 0,
          topFiveSellingProducts: [],
          topFiveSellingCategories: [],
        }),
      ),
      getClientAnalytics: vi.fn().mockReturnValue(
        of({
          totalSpent: 0,
          totalOrders: 0,
          totalFulfillmentOrders: 0,
          totalProductsPurchased: 0,
          totalPendingOrders: 0,
          totalConfirmedOrders: 0,
          totalProcessingOrders: 0,
          totalDeliveredOrders: 0,
          totalCancelledOrders: 0,
          topFivePurchasedProducts: [],
          topFiveFavoriteCategories: [],
        }),
      ),
    };
    await TestBed.configureTestingModule({
      imports: [ProfilePage],
      providers: [
        { provide: UserService, useValue: userService },
        { provide: MediaService, useValue: mediaService },
        { provide: ToastService, useValue: toast },
        { provide: AddressService, useValue: addressService },
        { provide: CartService, useValue: cartService },
        { provide: OrderService, useValue: orderService },
        { provide: ActivatedRoute, useValue: { snapshot: { data: {} } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProfilePage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads seller sales and calculates status shares from all orders', () => {
    userService.currentUser.set({ role: 'SELLER' });
    orderService.getSellerAnalytics.mockReturnValue(
      of({
        totalRevenue: 35,
        totalOrders: 4,
        totalProductsSold: 4,
        totalPendingOrders: 1,
        totalConfirmedOrders: 0,
        totalProcessingOrders: 0,
        totalDeliveredOrders: 2,
        totalCancelledOrders: 1,
        cancellationRate: 25,
        topFiveSellingProducts: [
          {
            productId: 'product-1',
            productName: 'Product',
            description: null,
            images: [],
            quantitySold: 3,
            totalRevenue: 35,
          },
        ],
        topFiveSellingCategories: ['Electronics', 'Fashion'],
      }),
    );

    component.selectTab('sales-analytics');

    expect(orderService.getSellerAnalytics).toHaveBeenCalled();
    expect(component.sellerStatusDistribution()).toEqual([
      { status: 'DELIVERED', label: 'Delivered', count: 2, percentage: 50 },
      { status: 'PENDING', label: 'Pending', count: 1, percentage: 25 },
      { status: 'CONFIRMED', label: 'Confirmed', count: 0, percentage: 0 },
      { status: 'PROCESSING', label: 'Processing', count: 0, percentage: 0 },
      { status: 'CANCELLED', label: 'Cancelled', count: 1, percentage: 25 },
    ]);
    expect(component.sellerAnalyticsSummary()).toEqual({
      totalOrders: 4,
      revenue: 35,
      productsSold: 4,
      cancellationRate: 25,
    });
    expect(component.topSellingProducts()[0].quantitySold).toBe(3);
    expect(component.topSellingCategories()).toEqual(['Electronics', 'Fashion']);
    fixture.detectChanges();
    const analyticsGrid = fixture.nativeElement.querySelector('.sales-analytics-grid') as HTMLElement;
    expect(Array.from(analyticsGrid.children).map((panel) => panel.getAttribute('aria-labelledby'))).toEqual([
      'sales-status-title',
      'top-products-title',
      'top-categories-title',
    ]);
    expect(fixture.nativeElement.querySelector('[aria-labelledby="top-categories-title"]').textContent)
      .toContain('Electronics');
    expect(fixture.nativeElement.querySelector('[aria-labelledby="top-categories-title"]').textContent)
      .toContain('Fashion');
  });

  it('fetches and renders customer analytics using the seller analytics layout', () => {
    userService.currentUser.set({ role: 'CLIENT' });
    orderService.getClientAnalytics.mockReturnValue(
      of({
        totalSpent: 42,
        totalOrders: 1,
        totalFulfillmentOrders: 2,
        totalProductsPurchased: 3,
        totalPendingOrders: 1,
        totalConfirmedOrders: 0,
        totalProcessingOrders: 0,
        totalDeliveredOrders: 1,
        totalCancelledOrders: 0,
        topFivePurchasedProducts: [
          {
            productId: 'product-1',
            productName: 'Keyboard',
            description: null,
            images: [],
            quantityPurchased: 3,
            totalSpent: 42,
          },
        ],
        topFiveFavoriteCategories: ['Electronics'],
      }),
    );

    component.selectTab('customer-analytics');

    expect(orderService.getClientAnalytics).toHaveBeenCalledOnce();
    expect(component.clientStatusDistribution()).toEqual([
      { status: 'DELIVERED', label: 'Delivered', count: 1, percentage: 50 },
      { status: 'PENDING', label: 'Pending', count: 1, percentage: 50 },
      { status: 'CONFIRMED', label: 'Confirmed', count: 0, percentage: 0 },
      { status: 'PROCESSING', label: 'Processing', count: 0, percentage: 0 },
      { status: 'CANCELLED', label: 'Cancelled', count: 0, percentage: 0 },
    ]);
    expect(component.analyticsTopProducts()[0]).toMatchObject({
      productName: 'Keyboard',
      quantity: 3,
      quantityLabel: 'purchased',
      amount: 42,
    });
    expect(component.analyticsTopCategories()).toEqual(['Electronics']);

    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.analytics-layout')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#top-products-title').textContent)
      .toContain('purchased');
    expect(fixture.nativeElement.querySelector('#top-categories-title').textContent)
      .toContain('favorite');
    expect(fixture.nativeElement.querySelector('[aria-labelledby="top-categories-title"]').textContent)
      .toContain('Electronics');
  });

  it('returns avatar URL and default avatar', () => {
    expect(component.getAvatarUrl()).toBe('/api/media/images/avatar.jpg');

    userService.currentUser.set(null);
    expect(component.getAvatarUrl()).toBe('images/AvatarMaker.png');
  });

  it('sets a local avatar preview', () => {
    const file = new File(['image'], 'avatar.png', { type: 'image/png' });
    const input = document.createElement('input');
    Object.defineProperty(input, 'files', { value: [file] });

    component.onUpdateAvatar({ target: input } as unknown as Event);

    expect(component.newAvatarUrl()).toBe('blob-preview');
  });

  it('deletes the new avatar', () => {
    component.createForm.controls.media.setErrors({ invalidMedia: true });
    component.onDeleteNewAvatar();

    expect(component.newAvatarUrl()).toBeNull();
    expect(mediaService.removeFiles).toHaveBeenCalled();
    expect(component.createForm.untouched).toBe(true);
  });

  it('ignores empty selections and rejects invalid image files', () => {
    component.onUpdateAvatar({ target: { files: [] } } as any);
    expect(mediaService.serveMediaLocaly).not.toHaveBeenCalled();

    const invalid = new File(['image'], 'avatar.bmp', { type: 'image/bmp' });
    component.onUpdateAvatar({ target: { files: [invalid] } } as any);

    expect(component.media?.errors).toEqual({ invalidMedia: true });
    expect(component.media?.touched).toBe(true);
    expect(mediaService.serveMediaLocaly).not.toHaveBeenCalled();
  });

  it('clears touched state before accepting a valid replacement', () => {
    component.createForm.controls.media.setErrors({ previous: true });
    component.createForm.controls.media.markAsTouched();
    const file = new File(['image'], 'avatar.png', { type: 'image/png' });

    component.onUpdateAvatar({ target: { files: [file] } } as any);

    expect(component.createForm.untouched).toBe(true);
    expect(component.newAvatarUrl()).toBe('blob-preview');
  });

  it('uploads the avatar and updates the current user', () => {
    const file = new File(['image'], 'avatar.png', { type: 'image/png' });
    mediaService.mediaItems.set([{ file, previewUrl: 'blob:avatar' }]);

    component.oneSubmit();

    expect(mediaService.UploadMedia).toHaveBeenCalled();
    const form = mediaService.UploadMedia.mock.calls[0][0] as FormData;
    expect(form.get('file')).toBe(file);
    expect(userService.currentUser()?.avatar).toBe('new-avatar.jpg');
    expect(component.newAvatarUrl()).toBeNull();
    expect(mediaService.removeFiles).toHaveBeenCalled();
  });

  it('reports avatar upload failures', () => {
    mediaService.mediaItems.set([{ file: new File(['image'], 'avatar.png') }]);
    mediaService.UploadMedia.mockReturnValue(
      throwError(() => ({ error: { message: 'upload failed' } })),
    );

    component.oneSubmit();

    expect(toast.show).toHaveBeenCalledWith('upload failed', 'error', 3500);
  });

  it('clears selected media when destroyed', () => {
    component.ngOnDestroy();
    expect(mediaService.removeFiles).toHaveBeenCalled();
  });

  it('reorders the previous items using the original address and create-order endpoint', () => {
    const address = {
      id: 'address-1',
      fullName: 'Customer',
      phone: '123456789',
      street: '1 Main St',
      city: 'Town',
      postalCode: 12345,
      country: 'Country',
    };
    addressService.getMyAddresses.mockReturnValue(of([address]));
    cartService.getMyCart.mockReturnValue(of([]));

    component.redoOrder([
      {
        id: 'order-1',
        orderGroupId: 'group-1',
        totalPrice: 20,
        status: 'DELIVERED',
        items: [
          {
            productId: 'product-1',
            productName: 'Product',
            productImage: [],
            quantity: 2,
            price: 10,
          },
        ],
        shippingAddress: address,
      },
    ]);

    expect(cartService.addItem).toHaveBeenCalledWith('product-1');
    expect(cartService.increaseItem).toHaveBeenCalledWith('product-1');
    expect(orderService.createOrder).toHaveBeenCalledWith({
      addressId: 'address-1',
      productIds: ['product-1'],
    });
    expect(addressService.addAddress).not.toHaveBeenCalled();
    expect(toast.show).toHaveBeenCalledWith('Your order has been placed again.', 'success', 3500);
  });

});
