import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { finalize, Observable } from 'rxjs';
import { API_URL } from '../../../../core/const/variables';
import { CartItemResponse, CartService } from '../../../../core/services/cart-service/cart.service';
import { ToastService } from '../../../../core/services/toast-service/toast.service';

@Component({
  imports: [CommonModule],
  selector: 'app-cart-page',
  styleUrl: './cart-page.css',
  templateUrl: './cart-page.html',
})
export class CartPage implements OnInit {
  private readonly cartService = inject(CartService);
  private readonly toastService = inject(ToastService);

  readonly items = signal<CartItemResponse[]>([]);
  readonly selectedProductIds = signal<Set<string>>(new Set());
  readonly isLoading = signal(false);
  readonly isClearing = signal(false);
  readonly updatingProductIds = signal<Set<string>>(new Set());
  private hasInitialisedSelection = false;

  readonly selectedItems = computed(() =>
    this.items().filter((item) => this.selectedProductIds().has(item.productId)),
  );
  readonly selectedQuantity = computed(() =>
    this.selectedItems().reduce((total, item) => total + item.quantity, 0),
  );
  readonly subtotal = computed(() =>
    this.selectedItems().reduce((total, item) => total + item.price * item.quantity, 0),
  );
  readonly allSelected = computed(
    () => this.items().length > 0 && this.selectedProductIds().size === this.items().length,
  );
  readonly hasPendingItemUpdates = computed(() => this.updatingProductIds().size > 0);

  ngOnInit(): void {
    this.loadCart();
  }

  loadCart(): void {
    this.isLoading.set(true);
    this.cartService
      .getMyCart()
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (items) => {
          this.items.set(items);
          const availableIds = new Set(items.map((item) => item.productId));
          if (!this.hasInitialisedSelection) {
            this.selectedProductIds.set(availableIds);
            this.hasInitialisedSelection = true;
          } else {
            this.selectedProductIds.update((selected) => new Set([...selected].filter((id) => availableIds.has(id))));
          }
        },
        error: (error) => this.showError(error, 'Unable to load your cart.'),
      });
  }

  toggleAll(): void {
    this.selectedProductIds.set(
      this.allSelected() ? new Set() : new Set(this.items().map((item) => item.productId)),
    );
  }

  toggleItem(productId: string): void {
    this.selectedProductIds.update((selected) => {
      const next = new Set(selected);
      next.has(productId) ? next.delete(productId) : next.add(productId);
      return next;
    });
  }

  increase(item: CartItemResponse): void {
    this.updateItem(item, this.cartService.increaseItem(item.productId), 'Quantity increased.');
  }

  decrease(item: CartItemResponse): void {
    this.updateItem(
      item,
      this.cartService.decreaseItem(item.productId),
      item.quantity === 1 ? `${item.name} was removed from your cart.` : 'Quantity decreased.',
    );
  }

  remove(item: CartItemResponse): void {
    this.updateItem(item, this.cartService.removeItem(item.productId), `${item.name} was removed from your cart.`);
  }

  clear(): void {
    if (this.isClearing() || this.hasPendingItemUpdates()) return;

    this.isClearing.set(true);
    this.cartService
      .clearCart()
      .pipe(finalize(() => this.isClearing.set(false)))
      .subscribe({
        next: () => {
          this.items.set([]);
          this.selectedProductIds.set(new Set());
          this.toastService.show('Your cart was cleared.', 'success', 3500);
        },
        error: (error) => this.showError(error, 'Unable to clear your cart.'),
      });
  }

  isUpdating(productId: string): boolean {
    return this.updatingProductIds().has(productId);
  }

  imageUrl(item: CartItemResponse): string {
    const imageUrl = item.imageUrls?.[0];
    if (!imageUrl) return 'images/noProductImage.png';
    return imageUrl.startsWith('http') ? imageUrl : `${API_URL}${imageUrl}`;
  }

  private updateItem(item: CartItemResponse, request: Observable<void>, successMessage: string): void {
    if (this.isUpdating(item.productId)) return;

    this.updatingProductIds.update((ids) => new Set(ids).add(item.productId));
    request
      .pipe(
        finalize(() =>
          this.updatingProductIds.update((ids) => {
            const next = new Set(ids);
            next.delete(item.productId);
            return next;
          }),
        ),
      )
      .subscribe({
        next: () => {
          this.toastService.show(successMessage, 'success', 3500);
          this.loadCart();
        },
        error: (error) => this.showError(error, 'Unable to update this cart item.'),
      });
  }

  private showError(error: any, fallbackMessage: string): void {
    this.toastService.show(error.error?.message || fallbackMessage, 'error', 3500);
  }
}
