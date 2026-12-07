import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, map, distinctUntilChanged } from 'rxjs';
import { API_URL } from '../../../../core/const/variables';
import {
  Order,
  OrderItem,
  OrderService,
} from '../../../../core/services/order-service/order.service';
import { ToastService } from '../../../../core/services/toast-service/toast.service';

type OrderStage = {
  status: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'DELIVERED';
  label: string;
  description: string;
  icon: string;
};

const NEXT_STATUS: Record<string, { status: OrderStage['status']; label: string }> = {
  PENDING: { status: 'CONFIRMED', label: 'Confirm order' },
  CONFIRMED: { status: 'PROCESSING', label: 'Process order' },
  PROCESSING: { status: 'DELIVERED', label: 'Mark as delivered' },
};

@Component({
  imports: [CommonModule, RouterLink],
  selector: 'app-order-management-page',
  styleUrl: './manage-seller-order-page.css',
  templateUrl: './manage-seller-order-page.html',
})
export class OrderManagementPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly orderService = inject(OrderService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastService = inject(ToastService);

  readonly order = signal<Order | null>(null);
  readonly isLoading = signal(true);
  readonly isUpdating = signal(false);
  private orderId = '';

  readonly stages: OrderStage[] = [
    {
      status: 'PENDING',
      label: 'Pending',
      description: 'The customer has placed this order.',
      icon: 'fa-receipt',
    },
    {
      status: 'CONFIRMED',
      label: 'Confirmed',
      description: 'You have confirmed the order.',
      icon: 'fa-circle-check',
    },
    {
      status: 'PROCESSING',
      label: 'Processing',
      description: 'The items are being prepared.',
      icon: 'fa-box-open',
    },
    {
      status: 'DELIVERED',
      label: 'Delivered',
      description: 'The order has been delivered.',
      icon: 'fa-house-circle-check',
    },
  ];

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => params.get('orderId')),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((orderId) => {
        if (!orderId) {
          this.toastService.show('Invalid order ID. Please try again.', 'error');
          this.router.navigate(['/order-management']);
          return;
        }

        this.orderId = orderId;
        this.loadOrder();
      });
  }

  loadOrder(): void {
    this.isLoading.set(true);
    this.orderService
      .getSellerOrder(this.orderId)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (order) => this.order.set(order),
        error: (error) => {
          this.order.set(null);
          this.toastService.show(
            error.error?.message || 'We could not load this order. Please try again.',
            'error',
          );
          this.router.navigate(['/order-management']);
        },
      });
  }

  advanceStatus(order: Order): void {
    if (this.isUpdating() || !NEXT_STATUS[order.status]) return;

    this.isUpdating.set(true);
    this.orderService
      .advanceSellerOrderStatus(order.id)
      .pipe(finalize(() => this.isUpdating.set(false)))
      .subscribe({
        next: () => {
          const nextStatus = NEXT_STATUS[order.status].status;
          this.order.update((current) => (current ? { ...current, status: nextStatus } : current));
          this.toastService.show(`Order ${nextStatus.toLowerCase()} successfully.`, 'success');
        },
        error: (error) => {
          this.toastService.show(
            error.error?.message || 'Unable to update this order. Please try again.',
            'error',
          );
        },
      });
  }

  nextActionLabel(status: string): string | null {
    return NEXT_STATUS[status]?.label ?? null;
  }

  stageNumber(status: string): number {
    return this.stages.findIndex((stage) => stage.status === status) + 1;
  }

  isStageComplete(status: string, stage: OrderStage): boolean {
    return this.stageNumber(status) > this.stageNumber(stage.status);
  }

  isCurrentStage(status: string, stage: OrderStage): boolean {
    return status === stage.status;
  }

  productImage(item: OrderItem): string {
    const image = item.productImage?.[0];
    if (!image) return 'images/noProductImage.png';
    return image.startsWith('http') ? image : `${API_URL}${image}`;
  }

  itemCount(order: Order): number {
    return order.items?.reduce((total, item) => total + item.quantity, 0) ?? 0;
  }

  statusLabel(status: string): string {
    return status.charAt(0) + status.slice(1).toLowerCase();
  }
}
