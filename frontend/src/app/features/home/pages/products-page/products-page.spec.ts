import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ProductsPage } from './products-page';
import { ProductService } from '../../../../core/services/product-service/product.service';
import { ToastService } from '../../../../core/services/toast-service/toast.service';

describe('ProductsPage', () => {
  let component: ProductsPage;
  let fixture: ComponentFixture<ProductsPage>;
  let productService: any;
  let toast: { show: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    productService = {
      allProducts: signal<any[]>([]),
      getProducts: vi.fn().mockReturnValue(of({ content: [], page: { totalPages: 1 } })),
    };
    toast = { show: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [ProductsPage],
      providers: [
        { provide: ProductService, useValue: productService },
        { provide: ToastService, useValue: toast },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductsPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('fetches public products', () => {
    component.fetchProducts();

    expect(productService.getProducts).toHaveBeenCalledWith(0, 20);
  });

  it('initializes the list and avoids duplicate or exhausted loads', () => {
    productService.allProducts.set([{ id: 'old' }]);
    component.ngOnInit();
    expect(productService.allProducts()).toEqual([]);

    productService.getProducts.mockClear();
    component.isLoading = true;
    component.fetchProducts();
    component.isLoading = false;
    component.hasMoreData = false;
    component.fetchProducts();
    expect(productService.getProducts).not.toHaveBeenCalled();
  });

  it('handles fetch errors', () => {
    productService.getProducts.mockReturnValue(throwError(() => ({ error: { message: 'down' } })));
    component.isLoading = false;
    component.hasMoreData = true;

    component.fetchProducts();

    expect(toast.show).toHaveBeenCalledWith('down', 'error', 3500);
  });

  it('builds media URLs', () => {
    expect(component.getMediaUrl('/media/images/m-1')).toBe('/api/media/images/m-1');
  });

  it('loads the next page when scrolling near the end', () => {
    const fetch = vi.spyOn(component, 'fetchProducts').mockImplementation(() => undefined);
    component.currentPage = 0;
    component.hasMoreData = true;
    component.isLoading = false;

    component.onWindowScroll();

    expect(component.currentPage).toBe(1);
    expect(fetch).toHaveBeenCalled();
  });
});
