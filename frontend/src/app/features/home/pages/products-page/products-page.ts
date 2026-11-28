import { Component, inject } from '@angular/core';
import { ProductService } from '../../../../core/services/product-service/product.service';
import { ToastService } from '../../../../core/services/toast-service/toast.service';
import { PaginatedProductsPage } from '../paginated-products-page';
import { ProductCardComponent } from '../../components/product-card/product-card';
import { CartService } from '../../../../core/services/cart-service/cart.service';
import { ProductResponse } from '../../../../core/shared/interfaces/Product';

@Component({
  imports: [ProductCardComponent],
  selector: 'app-products-page',
  styleUrl: './products-page.css',
  templateUrl: './products-page.html',
})
export class ProductsPage extends PaginatedProductsPage {
  productService = inject(ProductService);
  toastService = inject(ToastService);
  private cartService = inject(CartService);
  products = this.productService.allProducts;
  protected requestProducts(page: number, size: number) {
    return this.productService.getProducts(page, size);
  }

  protected showFetchError(message: string): void {
    this.toastService.show(message, 'error', 3500);
  }

  addToCart(product: ProductResponse): void {
    if (product.quantity < 1) {
      this.toastService.show('This product is out of stock.', 'error', 3500);
      return;
    }

    this.cartService.addItem(product.id).subscribe({
      next: () => this.toastService.show(`${product.name} was added to your cart.`, 'success', 3500),
      error: (error) =>
        this.toastService.show(error.error?.message || 'Unable to add this product to your cart.', 'error', 3500),
    });
  }
}
