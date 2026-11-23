import { Component, inject } from '@angular/core';
import { ProductService } from '../../../../core/services/product-service/product.service';
import { ToastService } from '../../../../core/services/toast-service/toast.service';
import { PaginatedProductsPage } from '../paginated-products-page';
import { ProductCardComponent } from '../../components/product-card/product-card';

@Component({
  imports: [ProductCardComponent],
  selector: 'app-products-page',
  styleUrl: './products-page.css',
  templateUrl: './products-page.html',
})
export class ProductsPage extends PaginatedProductsPage {
  productService = inject(ProductService);
  toastService = inject(ToastService);
  products = this.productService.allProducts;
  protected requestProducts(page: number, size: number) {
    return this.productService.getProducts(page, size);
  }

  protected showFetchError(message: string): void {
    this.toastService.show(message, 'error', 3500);
  }
}
