import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { finalize } from 'rxjs';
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
  Order,
  OrderService,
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
  readonly clientOrderGroups = signal<Order[][]>([]);
  readonly sellerOrders = signal<Order[]>([]);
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
  readonly viewingOrder = signal<Order | null>(null);
  readonly viewingShippingAddress = signal<ShippingAddress | null>(null);

  constructor(private route: ActivatedRoute) {
    const tab = this.route.snapshot.data['activeTab'];

    if (tab) {
      this.activeTab.set(tab);
      if (tab === 'order-management' || tab === 'order-tracking') {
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
    if (tab === 'order-management' || tab === 'order-tracking') {
      this.loadOrders();
    }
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
}
