import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { distinctUntilChanged, finalize, map } from 'rxjs';
import { API_URL } from '../../../../core/const/variables';
import {
  Order,
  OrderItem,
  OrderService,
} from '../../../../core/services/order-service/order.service';
import { ToastService } from '../../../../core/services/toast-service/toast.service';

type TrackingStage = {
  status: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'DELIVERED';
  label: string;
  description: string;
  icon: string;
};

@Component({
  imports: [CommonModule, RouterLink],
  selector: 'app-order-tracking-page',
  styleUrl: './track-client-order-page.css',
  templateUrl: './track-client-order-page.html',
})
export class OrderTrackingPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly orderService = inject(OrderService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  readonly order = signal<Order | null>(null);
  readonly isLoading = signal(true);
  private orderId = '';

  readonly stages: TrackingStage[] = [
    {
      status: 'PENDING',
      label: 'Order received',
      description: 'Your order has been placed.',
      icon: 'fa-receipt',
    },
    {
      status: 'CONFIRMED',
      label: 'Confirmed',
      description: 'The seller has confirmed your order.',
      icon: 'fa-circle-check',
    },
    {
      status: 'PROCESSING',
      label: 'Preparing',
      description: 'Your items are being prepared.',
      icon: 'fa-box-open',
    },
    {
      status: 'DELIVERED',
      label: 'Delivered',
      description: 'Your order has arrived.',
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
          this.order.set(null);
          this.isLoading.set(false);
          this.toastService.show('Invalid order ID. Please try again.', 'error');
          this.router.navigate(['/order-tracking']);
          return;
        }

        this.orderId = orderId;
        this.loadOrder();
      });
  }

  loadOrder(): void {
    if (!this.orderId) return;

    this.isLoading.set(true);
    this.orderService
      .getClientOrder(this.orderId)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (order) => this.order.set(order),
        error: (error) => {
          this.order.set(null);
          this.toastService.show(
            error.error?.message || 'We could not load this order. Please try again.',
            'error',
          );
          this.router.navigate(['/order-tracking']);
        },
      });
  }

  isCancelled(order: Order): boolean {
    return order.status === 'CANCELLED';
  }

  stageNumber(status: string): number {
    return this.stages.findIndex((stage) => stage.status === status) + 1;
  }

  isStageComplete(order: Order, stage: TrackingStage): boolean {
    return (
      !this.isCancelled(order) && this.stageNumber(order.status) > this.stageNumber(stage.status)
    );
  }

  isCurrentStage(order: Order, stage: TrackingStage): boolean {
    return !this.isCancelled(order) && order.status === stage.status;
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
