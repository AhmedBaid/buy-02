import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { Address, AddressService } from '../../../../core/services/adresse-service/address.service';
import { ToastService } from '../../../../core/services/toast-service/toast.service';

@Component({
  selector: 'app-address-panel',
  imports: [CommonModule],
  templateUrl: './address-panel.html',
  styleUrl: './address-panel.css',
})
export class AddressPanelComponent implements OnInit {
  private readonly addressService = inject(AddressService);
  private readonly toastService = inject(ToastService);

  readonly addresses = signal<Address[]>([]);
  readonly isLoading = signal(true);

  ngOnInit(): void {
    this.loadAddresses();
  }

  loadAddresses(): void {
    this.isLoading.set(true);
    this.addressService
      .getMyAddresses()
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (addresses) => this.addresses.set(addresses),
        error: (error) =>
          this.toastService.show(error.error?.message || 'Unable to load your saved addresses.', 'error', 3500),
      });
  }
}
