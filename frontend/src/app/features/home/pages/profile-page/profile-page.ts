import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { concatMap, finalize, from, map, Observable, of, switchMap, toArray } from 'rxjs';
import { UserService } from '../../../../core/services/user-service/user.service';
import { CommonModule } from '@angular/common';
import { MediaService } from '../../../../core/services/media-service/media.service';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ValidImage, VerifySize } from '../../../../core/utils/utils';
import { API_URL } from '../../../../core/const/variables';
import { DashboardPage } from '../dashboard-page/dashboard-page';
import { ToastService } from '../../../../core/services/toast-service/toast.service';
import { AddressPanelComponent } from '../../components/address-panel/address-panel';
import {
  Address,
  AddressRequest,
  AddressService,
} from '../../../../core/services/adresse-service/address.service';
import { CartItemResponse, CartService } from '../../../../core/services/cart-service/cart.service';
import {
  Order,
  OrderService,
  SellerAnalytics,
  ShippingAddress,
} from '../../../../core/services/order-service/order.service';
import { ActivatedRoute, RouterLink } from '@angular/router';

type ProfileTab =
  | 'products'
  | 'order-management'
  | 'sales-analytics'
  | 'addresses'
  | 'order-tracking'
  | 'customer-analytics';

type SellerOrderStatus = 'ALL' | 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'DELIVERED' | 'CANCELLED';

type AnalyticsOrderStatus = Exclude<SellerOrderStatus, 'ALL'>;
type AnalyticsCountField =
  | 'totalPendingOrders'
  | 'totalConfirmedOrders'
  | 'totalProcessingOrders'
  | 'totalDeliveredOrders'
  | 'totalCancelledOrders';

interface SellerStatusMetric {
  status: AnalyticsOrderStatus;
  label: string;
  count: number;
  percentage: number;
}

@Component({
  imports: [CommonModule, ReactiveFormsModule, RouterLink, DashboardPage, AddressPanelComponent],
  selector: 'app-profile-page',
  styleUrl: './profile-page.css',
  templateUrl: './profile-page.html',
})
export class ProfilePage implements OnDestroy {
  ngOnDestroy(): void {
    this.mediaService.removeFiles();
  }
  userService = inject(UserService);
  readonly activeTab = signal<ProfileTab>(
    this.userService.currentUser()?.role === 'SELLER' ? 'products' : 'addresses',
  );
  newAvatarUrl = signal<string | undefined | null>(this.userService.currentUser()?.avatar);
  mediaService = inject(MediaService);
  toastService = inject(ToastService);
  private readonly orderService = inject(OrderService);
  private readonly addressService = inject(AddressService);
  private readonly cartService = inject(CartService);
  readonly clientOrderGroups = signal<Order[][]>([]);
  readonly sellerOrders = signal<Order[]>([]);
  readonly sellerAnalytics = signal<SellerAnalytics | null>(null);
  readonly sellerStatusDistribution = computed<SellerStatusMetric[]>(() => {
    const analytics = this.sellerAnalytics();
    const totalOrders = analytics?.totalOrders ?? 0;
    const statuses: {
      status: AnalyticsOrderStatus;
      label: string;
      countField: AnalyticsCountField;
    }[] = [
      { status: 'DELIVERED', label: 'Delivered', countField: 'totalDeliveredOrders' },
      { status: 'PENDING', label: 'Pending', countField: 'totalPendingOrders' },
      { status: 'CONFIRMED', label: 'Confirmed', countField: 'totalConfirmedOrders' },
      { status: 'PROCESSING', label: 'Processing', countField: 'totalProcessingOrders' },
      { status: 'CANCELLED', label: 'Cancelled', countField: 'totalCancelledOrders' },
    ];

    return statuses.map(({ status, label, countField }) => {
      const count = analytics?.[countField] ?? 0;
      return {
        status,
        label,
        count,
        percentage: totalOrders === 0 ? 0 : (count / totalOrders) * 100,
      };
    });
  });
  readonly sellerAnalyticsSummary = computed(() => {
    const analytics = this.sellerAnalytics();

    return {
      totalOrders: analytics?.totalOrders ?? 0,
      revenue: analytics?.totalRevenue ?? 0,
      productsSold: analytics?.totalProductsSold ?? 0,
      cancellationRate: analytics?.cancellationRate ?? 0,
    };
  });
  readonly topSellingProducts = computed(
    () => this.sellerAnalytics()?.topFiveSellingProducts ?? [],
  );
  readonly topSellingCategories = computed(
    () => this.sellerAnalytics()?.topFiveSellingCategories ?? [],
  );
  readonly redoingOrderGroupId = signal<string | null>(null);
  readonly selectedSellerOrderStatus = signal<SellerOrderStatus>('ALL');
  readonly filteredSellerOrders = computed(() => {
    const status = this.selectedSellerOrderStatus();
    return status === 'ALL'
      ? this.sellerOrders()
      : this.sellerOrders().filter((order) => order.status === status);
  });
  readonly sellerOrderStatusOptions: { value: SellerOrderStatus; label: string }[] = [
    { value: 'ALL', label: 'All statuses' },
    { value: 'PENDING', label: 'Pending' },
    { value: 'CONFIRMED', label: 'Confirmed' },
    { value: 'PROCESSING', label: 'Processing' },
    { value: 'DELIVERED', label: 'Delivered' },
    { value: 'CANCELLED', label: 'Cancelled' },
  ];
  readonly isLoadingOrders = signal(false);
  readonly isLoadingAnalytics = signal(false);
  readonly sellerAnalyticsError = signal(false);
  readonly viewingOrder = signal<Order | null>(null);
  readonly viewingShippingAddress = signal<ShippingAddress | null>(null);

  constructor(private route: ActivatedRoute) {
    const tab = this.route.snapshot.data['activeTab'];

    if (tab) {
      this.activeTab.set(tab);
      if (tab === 'sales-analytics') {
        this.loadSellerAnalytics();
      } else if (tab === 'order-management' || tab === 'order-tracking') {
        this.loadOrders();
      }
    }
  }

  createForm = new FormGroup({
    media: new FormControl(),
  });

  get media() {
    return this.createForm.get('media');
  }

  get isSeller(): boolean {
    return this.userService.currentUser()?.role === 'SELLER';
  }

  selectTab(tab: ProfileTab): void {
    this.activeTab.set(tab);
    if (tab === 'sales-analytics') {
      this.loadSellerAnalytics();
    } else if (tab === 'order-management' || tab === 'order-tracking') {
      this.loadOrders();
    }
  }

  loadSellerAnalytics(): void {
    if (this.isLoadingAnalytics()) return;

    this.isLoadingAnalytics.set(true);
    this.sellerAnalyticsError.set(false);
    this.orderService
      .getSellerAnalytics()
      .pipe(finalize(() => this.isLoadingAnalytics.set(false)))
      .subscribe({
        next: (analytics) => this.sellerAnalytics.set(analytics),
        error: (error) => {
          this.sellerAnalyticsError.set(true);
          this.toastService.show(
            error.error?.message || 'Unable to load sales analytics.',
            'error',
            3500,
          );
        },
      });
  }

  setSellerOrderStatus(event: Event): void {
    this.selectedSellerOrderStatus.set(
      (event.target as HTMLSelectElement).value as SellerOrderStatus,
    );
  }

  loadOrders(): void {
    if (this.isLoadingOrders()) return;

    this.isLoadingOrders.set(true);
    if (this.isSeller) {
      this.orderService
        .getSellerOrders()
        .pipe(finalize(() => this.isLoadingOrders.set(false)))
        .subscribe({
          next: (orders) => {
            this.sellerOrders.set(orders);
          },
          error: (error) => this.showOrdersError(error),
        });
      return;
    }

    this.orderService
      .getClientOrders()
      .pipe(finalize(() => this.isLoadingOrders.set(false)))
      .subscribe({
        next: (orders) => {
          this.clientOrderGroups.set(orders);
        },
        error: (error) => this.showOrdersError(error),
      });
  }

  itemCount(order: Order): number {
    return order.items?.reduce((count, item) => count + item.quantity, 0) ?? 0;
  }

  groupTotal(orders: Order[]): number {
    return orders.reduce((total, order) => total + order.totalPrice, 0);
  }

  groupItemCount(orders: Order[]): number {
    return orders.reduce((count, order) => count + this.itemCount(order), 0);
  }

  shippingLine(address: ShippingAddress): string {
    return `${address.street}, ${address.city}, ${address.postalCode}, ${address.country}`;
  }

  showOrderAction(action: 'track' | 'cancel' | 'redo' | 'manage'): void {
    const label = {
      track: 'Order tracking',
      cancel: 'Order cancellation',
      redo: 'Redo order',
      manage: 'Order management',
    }[action];
    this.toastService.show(`${label} will be available soon.`, 'info', 3500);
  }

  redoOrder(group: Order[]): void {
    if (group.length === 0 || this.redoingOrderGroupId()) return;

    const groupId = group[0].orderGroupId;
    const productQuantities = this.productQuantities(group);
    if (productQuantities.size === 0) {
      this.toastService.show('This order has no products to reorder.', 'error', 3500);
      return;
    }

    this.redoingOrderGroupId.set(groupId);
    this.addressService
      .getMyAddresses()
      .pipe(
        switchMap((addresses) => {
          const previousAddress = group[0].shippingAddress;
          const matchingAddress = addresses.find((address) =>
            this.matchesAddress(address, previousAddress),
          );
          return matchingAddress
            ? of(matchingAddress)
            : this.addressService.addAddress(this.addressRequest(previousAddress));
        }),
        switchMap((address) =>
          this.cartService.getMyCart().pipe(
            switchMap((items) => this.prepareCartForRedo(productQuantities, items)),
            switchMap(() =>
              this.orderService.createOrder({
                addressId: address.id,
                productIds: [...productQuantities.keys()],
              }),
            ),
          ),
        ),
        finalize(() => this.redoingOrderGroupId.set(null)),
      )
      .subscribe({
        next: (orders) => {
          if (orders.length > 0) {
            this.clientOrderGroups.update((groups) => [orders, ...groups]);
          }
          this.toastService.show('Your order has been placed again.', 'success', 3500);
        },
        error: (error) => {
          this.toastService.show(
            error.error?.message ||
              'Unable to redo this order. The cart may have been updated; review it before retrying.',
            'error',
            3500,
          );
        },
      });
  }

  private productQuantities(group: Order[]): Map<string, number> {
    const quantities = new Map<string, number>();
    for (const order of group) {
      for (const item of order.items ?? []) {
        quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
      }
    }
    return quantities;
  }

  private prepareCartForRedo(
    productQuantities: Map<string, number>,
    cartItems: CartItemResponse[],
  ): Observable<void> {
    const updates: Observable<void>[] = [];

    for (const [productId, targetQuantity] of productQuantities) {
      const currentQuantity = cartItems.find((item) => item.productId === productId)?.quantity ?? 0;
      let quantity = currentQuantity;

      if (quantity === 0) {
        updates.push(this.cartService.addItem(productId));
        quantity = 1;
      }

      while (quantity < targetQuantity) {
        updates.push(this.cartService.increaseItem(productId));
        quantity++;
      }
      while (quantity > targetQuantity) {
        updates.push(this.cartService.decreaseItem(productId));
        quantity--;
      }
    }

    return from(updates).pipe(
      concatMap((update) => update),
      toArray(),
      map(() => undefined),
    );
  }

  private matchesAddress(address: Address, snapshot: ShippingAddress): boolean {
    return (
      address.fullName.trim() === snapshot.fullName.trim() &&
      address.phone.trim() === snapshot.phone.trim() &&
      address.street.trim() === snapshot.street.trim() &&
      address.city.trim() === snapshot.city.trim() &&
      address.postalCode === snapshot.postalCode &&
      address.country.trim() === snapshot.country.trim()
    );
  }

  private addressRequest(snapshot: ShippingAddress): AddressRequest {
    return {
      fullName: snapshot.fullName,
      phone: snapshot.phone,
      street: snapshot.street,
      city: snapshot.city,
      postalCode: snapshot.postalCode,
      country: snapshot.country,
    };
  }

  private showOrdersError(error: any): void {
    this.toastService.show(error.error?.message || 'Unable to load your orders.', 'error', 3500);
  }

  getAvatarUrl(): string {
    const avatar = this.userService.currentUser()?.avatar;

    if (avatar) {
      return `${API_URL}/media/images/${avatar}`;
    }

    return 'images/AvatarMaker.png';
  }

  onUpdateAvatar(event: Event) {
    const inputElement = event.target as HTMLInputElement;
    if (!inputElement.files || inputElement.files.length === 0) {
      return;
    }
    const file = inputElement.files[0];

    if ((!ValidImage(file.type) || !VerifySize(file.size)) && file.type.startsWith('image/')) {
      this.createForm.controls.media.markAllAsTouched();
      this.createForm.controls.media.setErrors({
        invalidMedia: true,
      });
      return;
    }

    if (this.createForm.invalid) {
      this.createForm.markAsUntouched();
    }

    const file_url = this.mediaService.serveMediaLocaly(file);

    this.newAvatarUrl.set(file_url);
  }

  onDeleteNewAvatar() {
    this.mediaService.removeFiles();
    this.newAvatarUrl.set(null);
    if (this.createForm.invalid) {
      this.createForm.markAsUntouched();
    }
  }

  oneSubmit() {
    const form = new FormData();
    form.append('file', this.mediaService.mediaItems()[0].file);
    this.mediaService.UploadMedia(form).subscribe({
      next: (res) => {
        this.userService.currentUser.update((prev) =>
          prev
            ? {
                ...prev,
                avatar: res.MediaId,
              }
            : null,
        );

        this.newAvatarUrl.set(null);
        this.mediaService.removeFiles();
      },
      error: (err) => {
        const errorMessage = err.error?.message || 'An error occurred while uploading the avatar.';
        this.toastService.show(errorMessage, 'error', 3500);
      },
    });
  }

  cancelOrder(groupId: string): void {
    this.orderService.cancelClientOrder(groupId).subscribe({
      next: () => {
        this.clientOrderGroups.update((groups) =>
          groups.map((group) =>
            group.map((order) =>
              order.orderGroupId === groupId ? { ...order, status: 'CANCELLED' } : order,
            ),
          ),
        );
        this.toastService.show('Order cancelled successfully.', 'success', 3500);
      },
      error: (error) => {
        console.log('Error cancelling order:', error);
        const errorMessage =
          error.error?.message || 'Unable to cancel the order. Please try again.';
        this.toastService.show(errorMessage, 'error', 3500);
      },
    });
  }

  productImage(images: string[] | null | undefined): string {
    const image = images?.[0];
    if (!image) return 'images/noProductImage.png';
    return image.startsWith('http') ? image : `${API_URL}${image}`;
  }
}
